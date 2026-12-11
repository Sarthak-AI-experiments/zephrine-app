"use client";

import Image from "next/image";

const RecipeCard = ({ title, description, graph }: { title: string; description: string; graph: string }) => {
    return (
      <div className="bg-white rounded-xl p-4 sm:p-6 border border-gray-200 hover:border-[#4F378A] transition-all cursor-pointer min-h-[250px] sm:min-h-[350px] flex flex-col justify-between shadow-[0px_0px_1px_0px_rgba(0,0,0,0.3),0px_2px_10px_0px_rgba(0,0,0,0.06),0px_0px_5px_0px_rgba(0,0,0,0.02)]">
        <div>
          <h3 className="text-lg sm:text-xl text-black font-semibold mb-2">{title}</h3>
          <p className="text-base sm:text-lg text-black mb-4">{description}</p>
        </div>
        <Image
          src={graph}
          alt={`${title} graph`}
          width={300}
          height={100}
          className="w-full scale-90 mt-auto"
        />
      </div>
    );
  };

  export default RecipeCard;