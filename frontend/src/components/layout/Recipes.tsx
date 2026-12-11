'use client';

import Image from "next/image";
import { useRouter } from "next/navigation";
import FullTable, { SortDescriptor } from "../HeroUI/Table/FullTable";
import React, { useState, useEffect, useCallback } from 'react';
import { getMyRecipes, Recipe } from '../../lib/api/backend/get_my_recipes/index';
import { formatDate } from '../../lib/utils/dateUtils';
import { useBacktestStore } from '@/store/backtestStore';
import { duplicateRecipe, renameRecipe } from '@/lib/api/backend/recipes';
import { deleteRecipe } from "@/lib/api/recipes/deleteRecipe";
import ExistingRecipes from './ExistingRecipes';
// import RecipeCard from './RecipeCard';
import ActionMenu from './ActionMenu';
import CustomSpinner from "../HeroUI/Spinner/Spinner";
import { exportRecipe } from '@/lib/api/backend/export_all_recipes/recipeExport';
import debounce from 'lodash.debounce';
import { Button } from "../HeroUI/Button/Button";
import { showSuccessToast, showErrorToast } from '@/components/HeroUI/Toast';
import { useAuthStore } from '@/store/authStore';
import { downloadOosDataCsv } from '@/lib/api/backend/auth';
// import { useHyperparamsStore } from '@/store/hyperparamsStore';
import { Tooltip } from "@heroui/react";
import CreateRecipeModal from './CreateRecipeModal';


const Recipes = () => {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(6);
  const [showResults, setShowResults] = useState(false);
  const { clearBacktest } = useBacktestStore();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);
  const [showCreateRecipeModal, setShowCreateRecipeModal] = useState(false);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [newRecipeName, setNewRecipeName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isDownloadingCsv, setIsDownloadingCsv] = useState(false);
  const user = useAuthStore(state => state.user);
  const [sortDescriptor, setSortDescriptor] = useState<SortDescriptor>({
    column: "created_at" as string,
    direction: "descending"
  });
  const [userRequestedSort, setUserRequestedSort] = useState(false);
  const [errorMsg, setErrormsg] = useState<string | null>(null);

  const debouncedSearch = useCallback(
    debounce(async (query: string) => {
      try {
        setErrormsg(null);
        const sortParams = userRequestedSort ? {
          sortBy: String(sortDescriptor.column) || "",
          sortOrder: sortDescriptor.direction === "ascending" ? "asc" as const : "desc" as const
        } : {
          sortBy: "created_at",
          sortOrder: "desc" as const
        };
        const response = await getMyRecipes(
          1,
          rowsPerPage,
          query,
          sortParams.sortBy,
          sortParams.sortOrder
        );
        setRecipes(response.data.recipes);
        setTotalPages(response.data.total_pages);
        setTotalCount(response.data.total_count);
        setCurrentPage(response.data.page);
      } catch (error: any) {
        setErrormsg(error.response?.data?.message || 'An error occurred');
      }
    }, 500),
    [rowsPerPage, sortDescriptor, userRequestedSort]
  );

  const handleExportRecipe = async (recipeId: string) => {
    try {
      await exportRecipe(recipeId);
      showSuccessToast("Success!", 'Recipe exported successfully');
    } catch (error) {
      showErrorToast("Error!", 'Failed to export recipe');
      console.error(error)
    } finally {
      setShowExportConfirm(false);
      setSelectedRecipeId(null);
    }
  };

  const handleDownloadCsv = async (recipeId: string) => {
    if (!recipeId) return;
    setIsDownloadingCsv(true);
    try {
      const blob = await downloadOosDataCsv(recipeId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `recipe-${recipeId}-oos-data.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showSuccessToast("Success!", "CSV data downloaded successfully");
    } catch (error: any) {
      console.error('Error downloading CSV:', error);
      showErrorToast("Error!", error.message || "Failed to download CSV data");
    } finally {
      setIsDownloadingCsv(false);
    }
  };

  const fetchRecipes = async (page: number, itemsPerPage: number = rowsPerPage, query?: string) => {
    setIsLoading(true);
    try {
      const sortParams = userRequestedSort ? {
        sortBy: String(sortDescriptor.column) || "",
        sortOrder: sortDescriptor.direction === "ascending" ? "asc" as const : "desc" as const
      } : {
        sortBy: "created_at",
        sortOrder: "desc" as const
      };
      const response = await getMyRecipes(
        page,
        itemsPerPage,
        query,
        sortParams.sortBy,
        sortParams.sortOrder
      );
      setRecipes(response.data.recipes);
      setTotalPages(response.data.total_pages);
      setTotalCount(response.data.total_count);
      setCurrentPage(response.data.page);
    } catch (error) {
      console.error('Error fetching recipes:', error);
      setRecipes([])
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes(currentPage, rowsPerPage, searchQuery);
  }, [currentPage, rowsPerPage, sortDescriptor]);

  useEffect(() => {
    return () => {
      clearBacktest()
    }
  }, [])

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleRowsPerPageChange = (newRowsPerPage: number) => {
    setRowsPerPage(newRowsPerPage);
    setCurrentPage(1);
    fetchRecipes(1, newRowsPerPage, searchQuery);
  };

  const handleSortChange = (descriptor: SortDescriptor) => {
    setSortDescriptor({
      column: String(descriptor.column),
      direction: descriptor.direction
    });
    setUserRequestedSort(true);
    setCurrentPage(1);
  };

  const handleCellClick = (e: React.MouseEvent, item: Recipe, columnKey: React.Key) => {
    if (columnKey === 'actions') {
      e.stopPropagation();
      return;
    }
    handleRowAction(item.id);
  };

  const handleRowAction = async (key: React.Key) => {
    const recipe = recipes?.find(r => r.id === key);
    if (!recipe) return;
    setIsLoading(true);
    try {
      // setLoading(true);
      // const backtestData = await getBacktestResults(recipe.id);
      // setCurrentBacktest(backtestData);
      // if (backtestData && backtestData.hyperparameters) {
      //   loadFromBacktestResponse(backtestData);
      // }
      // // router.push(`/existing-recipe/${recipe.id}`);
      // setShowResults(true);
      router.push(`/existing-recipe/${recipe.id}`);
    } catch (error) {
      console.error('Error navigating to recipe details:', error);
      showErrorToast("Error!", 'Failed to navigate to recipe details');
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsLoading(true);
    if (!selectedRecipeId) return;
    try {
      await deleteRecipe(selectedRecipeId);
      await fetchRecipes(currentPage);
      showSuccessToast("Success!", "Recipe deleted successfully");
      setShowDeleteConfirm(false);
      setSelectedRecipeId(null);
    } catch (error) {
      console.error('Error deleting recipe:', error);
    } finally {
      setIsLoading(false)
    }
  };

  const handleRename = async () => {
    setIsLoading(true);
    if (!selectedRecipeId || !newRecipeName.trim()) return;
    try {
      await renameRecipe(selectedRecipeId, newRecipeName.trim());
      await fetchRecipes(currentPage);
      showSuccessToast("Success!", 'Recipe renamed successfully!');
    } catch (error) {
      console.error('Error renaming recipe:', error);
      showErrorToast("Error!", 'Failed to rename recipe');
    } finally {
      setIsLoading(false)
      setShowRenameModal(false);
      setSelectedRecipeId(null);
      setNewRecipeName("");
    }
  };

  const handleDuplicate = async (recipeId: string) => {
    setIsLoading(true);
    try {
      await duplicateRecipe(recipeId);
      await fetchRecipes(currentPage);
      showSuccessToast("Success!", 'Recipe duplicated successfully!');
    } catch (error) {
      console.error('Error duplicating recipe:', error);
      showErrorToast("Error!", 'Failed to duplicate recipe');
    } finally {
      setIsLoading(false)
      setShowDuplicateConfirm(false);
      setSelectedRecipeId(null);
    }
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    debouncedSearch(value);
  };

  const tableColumns = [
    {
      name: 'NAME',
      uid: 'name',
      sortable: true
    },
    {
      name: 'DATE CREATED',
      uid: 'created_at',
      sortable: true
    },
    {
      name: 'LAST EDITED',
      uid: 'last_edited_at',
      sortable: true
    },
    {
      name: 'ACTIONS',
      uid: 'actions',
      sortable: false
    }
  ];

  if (showResults) {
    return (
      <div className="w-full relative">
        {isLoading && <CustomSpinner />}
        <ExistingRecipes setShowResults={setShowResults} />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 w-full">
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6">
        <div className="flex items-center gap-2 mb-4 sm:mb-0">
          <Image
            src="/images/new_users/Book Minimalistic.svg"
            alt="Book Icon"
            width={24}
            height={24}
            className="w-6 h-6"
          />
          <h1 className="text-xl sm:text-2xl text-black font-semibold">My Recipes</h1>
        </div>
        <div className="flex items-center w-full sm:w-auto justify-center sm:justify-start">
          {!isLoading && recipes?.length === 0 &&
            <Button
              variant="flat"
              size="lg"
              className="bg-[#4F378A] text-white px-4 sm:px-8 py-2 sm:py-3 text-sm font-bold rounded-[10px] flex items-center gap-2 hover:bg-[#402B6B] transition-all shadow-md"
              onPress={() => setShowCreateRecipeModal(true)}
            >
              <span className="text-base sm:text-lg font-semibold"> +  Create Recipe</span>
            </Button>}
        </div>
      </div>
      <div className="mb-12 mt-10">
        {recipes === null ? (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <CustomSpinner />
          </div>
        )

          : recipes.length === 0 ? (
            <div
              className="
              p-6
              bg-[#FAFBFF]
              border
              border-gray-200
              shadow-[0_0_10px_rgba(0,0,0,0.05)]
              rounded-lg
              overflow-hidden
            "
            >
              <table className="w-full border-separate
                border-spacing-0 table-fixed">
                <thead className="bg-[#F4F4F5] rounded-lg">
                  <tr className="border-b border-gray-200">
                    <th
                      className="
                      px-4 py-3
                      text-left
                      text-[#71717A]
                      text-[12px]
                      font-semibold
                      leading-[20px]
                      uppercase
                      align-middle
                      first:rounded-tl-lg
                      last:rounded-tr-lg
                      
                    "
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      Name
                    </th>
                    <th
                      className="
                      px-4 py-3
                      text-left
                      text-[#71717A]
                      text-[12px]
                      font-semibold
                      leading-[20px]
                      uppercase
                      align-middle
                    "
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      Date Created
                    </th>
                    <th
                      className="
                      px-4 py-3
                      text-left
                      text-[#71717A]
                      text-[12px]
                      font-semibold
                      leading-[20px]
                      uppercase
                      align-middle
                    "
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      Last Edited
                    </th>
                    <th
                      className="
                      px-4 py-3
                      text-left
                      text-[#71717A]
                      text-[12px]
                      font-semibold
                      leading-[20px]
                      uppercase
                      align-middle
                    "
                      style={{ fontFamily: "Inter, sans-serif" }}
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center">
                      <div className="flex flex-col items-center justify-center py-12">
                        <button
                          className="relative group mb-4"
                          onClick={() => router.push("/create-recipe")}
                        >
                          <div className="relative flex items-center justify-center">
                            <Image
                              src="/images/table/Ellipse 605.svg"
                              alt="Background Circle"
                              width={38}
                              height={38}
                              className="absolute"
                            />
                            <div
                              className="relative border-2 border-dashed border-[#CCC2DC] rounded-2xl py-8 px-5 z-10"
                              style={{
                                borderStyle: "dashed",
                                borderWidth: "3px",
                              }}
                            >
                              <Image
                                src="/images/table/Group 33.png"
                                alt="Create Recipe"
                                width={24}
                                height={24}
                                className="relative"
                              />
                            </div>
                          </div>
                        </button>
                        <p className="text-[#757575] text-xs sm:text-sm text-center">
                          Create a recipe to begin
                        </p>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="w-[100%]">
              <FullTable
                data={recipes}
                isLoading={isLoading}
                columns={tableColumns}
                initialVisibleColumns={['name', 'created_at', 'last_edited_at', 'actions']}
                allowSelection={false}
                allowStatusFilter={false}
                searchPlaceholder="Search by name..."
                searchValue={searchQuery}
                onSearch={handleSearch}
                customEmptyContent={
                  errorMsg
                    ? errorMsg
                    : (searchQuery ? `No recipe with the name "${searchQuery}" found` : "No recipes found")
                }
                addNewButton={{
                  label: "+ Create Recipe",
                  onClick: () => setShowCreateRecipeModal(true)
                }}
                onPageChange={handlePageChange}
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={totalCount}
                onRowsPerPageChange={handleRowsPerPageChange}
                onRowAction={undefined}
                onSortChange={handleSortChange}
                renderCell={(item: Recipe, columnKey) => {
                  const content = columnKey === 'actions' ? (
                    <div className="flex justify-center">
                      <div className="flex items-center gap-2">
                        {isDownloadingCsv && selectedRecipeId === item.id && (
                          <div className="h-5 w-5 border-2 border-green-600 border-t-transparent rounded-full animate-spin"></div>
                        )}
                        <ActionMenu
                          onEdit={() => {
                            setSelectedRecipeId(item.id);
                            setNewRecipeName(item.name);
                            setShowRenameModal(true);
                          }}
                          onDuplicate={() => {
                            setSelectedRecipeId(item.id);
                            if (item.id) handleDuplicate(item.id);
                          }}
                          onExport={() => {
                            setSelectedRecipeId(item.id);
                            setShowExportConfirm(true);
                          }}
                          onDelete={() => {
                            setSelectedRecipeId(item.id);
                            setShowDeleteConfirm(true);
                          }}
                          onDownloadCsv={user ? () => {
                            setSelectedRecipeId(item.id);
                            handleDownloadCsv(item.id);
                          } : undefined}
                        />
                      </div>
                    </div>
                  ) : (
                    <span className="text-black">
                      {columnKey === "created_at" || columnKey === "last_edited_at" ? (
                        formatDate(item[columnKey])
                      ) : columnKey === "name" ? (
                        <Tooltip
                          content={item.name}
                          showArrow
                          placement="top-start"
                          classNames={{
                            base: [
                              "before:bg-white dark:before:bg-white",
                            ],
                            content: ["py-2 px-4 shadow-xl", "text-black bg-gradient-to-br from-white to-white"],
                          }}
                        >
                          <span className="block max-w-[200px] overflow-hidden whitespace-nowrap text-ellipsis">
                            {item.name}
                          </span>
                        </Tooltip>
                      ) : (
                        item[columnKey as keyof Recipe]
                      )}
                    </span>
                  );

                  return (
                    <div onClick={(e) => handleCellClick(e, item, columnKey)}>
                      {content}
                    </div>
                  );
                }}
              />
            </div>
          )}
      </div>

      {/* Examples Section */}
      {/* <div>
        <h2 className="text-lg sm:text-xl text-black mt-8 sm:mt-10 mb-6">Get started with one of our examples</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          <RecipeCard
            title="Volatility SVM"
            description="Leverages Support Vector Machines to predict and act on volatility-driven market changes."
            graph="/images/new_users/Line and bar chart.svg"
          />
          <RecipeCard
            title="Momentum LSTM"
            description="Uses Long Short-Term Memory networks to capture momentum trends in sequential price data."
            graph="/images/new_users/Line and bar chart.svg"
          />
          <RecipeCard
            title="ArbitrageForest"
            description="Harnesses Random Forest algorithms to uncover and exploit arbitrage opportunities."
            graph="/images/new_users/Line and bar chart.svg"
          />
        </div>
      </div> */}

      {showRenameModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg text-black font-semibold mb-4">Rename Recipe</h3>
            <input
              type="text"
              value={newRecipeName}
              onChange={(e) => setNewRecipeName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 mb-4 text-black"
              placeholder="Enter new recipe name"
            />
            <div className="flex justify-end gap-4">
              <Button
                onPress={() => {
                  setShowRenameModal(false);
                  setSelectedRecipeId(null);
                  setNewRecipeName("");
                }}
                variant="bordered"
                className="px-4 py-2 transition-all text-[#4F378B] border-2 border-gray-300 "
              >
                Cancel
              </Button>
              <Button
                onPress={handleRename}
                variant="flat"
                className="px-4 py-2 bg-[#4F378A] text-white hover:bg-[#402B6B] transition-all"
                disabled={!newRecipeName.trim()}
              >
                Rename
              </Button>
            </div>
          </div>
        </div>
      )}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg text-black font-semibold mb-4">Delete Recipe</h3>
            <p className="mb-6 text-black">Are you sure you want to delete this recipe? This action cannot be undone.</p>
            <div className="flex justify-end gap-4">
              <Button
                onPress={() => {
                  setShowDeleteConfirm(false);
                  setSelectedRecipeId(null);
                }}
                variant="bordered"
                color="default"
                className="px-4 py-2 hover:text-gray-800 border-2 border-gray-300 text-[#4F378B]"
              >
                Cancel
              </Button>
              <Button
                onPress={handleDelete}
                variant="solid"
                color="danger"
                className="px-4 py-2"
              >
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
      {showExportConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg text-[#4F378A] font-semibold mb-4">Export Recipe</h3>
            <p className="text-gray-600 mb-4">Are you sure you want to export this recipe?</p>
            <div className="flex justify-end gap-4">
              <Button
                onPress={() => {
                  setShowExportConfirm(false);
                  setSelectedRecipeId(null);
                }}
                variant="bordered"
                className="px-4 py-2 transition-all border-2 border-gray-300 text-[#4F378B] hover:text-gray-800"
              >
                Cancel
              </Button>
              <Button
                onPress={() => selectedRecipeId && handleExportRecipe(selectedRecipeId)}
                variant="solid"
                color="secondary"
                className="px-4 py-2 bg-[#4F378A] transition-all"
              >
                Export
              </Button>
            </div>
          </div>
        </div>
      )}
      {showDuplicateConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg text-[#4F378A] font-semibold mb-4">Duplicate Recipe</h3>
            <p className="text-gray-600 mb-4">Are you sure you want to duplicate this recipe?</p>
            <div className="flex justify-end gap-4">
              <button
                onClick={() => {
                  setShowDuplicateConfirm(false);
                  setSelectedRecipeId(null);
                }}
                className="px-4 py-2 bg-gray-400 rounded-md hover:bg-gray-600 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => selectedRecipeId && handleDuplicate(selectedRecipeId)}
                className="px-4 py-2 bg-[#4F378A] text-white rounded-md hover:bg-[#402B6B] transition-all"
              >
                Duplicate
              </button>
            </div>
          </div>
        </div>
      )}
      {showCreateRecipeModal && (
        <CreateRecipeModal
          isOpen={showCreateRecipeModal}
          onClose={() => setShowCreateRecipeModal(false)}
        />
      )}
    </div>
  );
};

export default Recipes;