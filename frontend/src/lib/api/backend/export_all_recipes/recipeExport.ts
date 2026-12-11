import { API_URL } from "@/config/brand";
import { useAuthStore } from "@/store/authStore";
const API_BASE_URL = `${API_URL}/api/v2`;

export const exportAllRecipes = async () =>{
    try {
        const response = await fetch(`${API_BASE_URL}/export-recipes`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${useAuthStore.getState().token}`,
                'Content-Type': 'application/json',
            },
        });
        if(!response.ok){
            throw new Error("Failed to export recipes");
        }
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'recipes_export.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return true;
    } catch(error){
        console.error("Error exporting recipes:", error);
        throw error;
    }
};

export const exportRecipe = async (recipeId: string) =>{
    try{
        const response = await fetch(`${API_BASE_URL}/export-recipes?recipe_id=${recipeId}`,{
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${useAuthStore.getState().token}`,
                'Content-Type': 'application/json'
            }
        });
        if(!response.ok){
            throw new Error('Failed to export recipe');
        }
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `recipe_${recipeId}_export.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return true;
    } catch(error){
        console.error("Error exporting recipe:", error);
        throw error;
    }
}