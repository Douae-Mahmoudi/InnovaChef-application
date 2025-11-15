// components/RecipeCard.jsx
import React from "react";

/**
 * Composant représentant une carte de recette.
 *
 * Affiche l'image, le titre et les informations principales d'une recette.
 * La carte est cliquable et déclenche un callback avec les données de la recette.
 *
 * @param {Object} props - Propriétés du composant.
 * @param {Object} props.recipe - Données de la recette.
 * @param {string} props.recipe.title - Titre de la recette.
 * @param {string} props.recipe.image - URL de l'image de la recette.
 * @param {number} props.recipe.readyInMinutes - Temps de préparation en minutes.
 * @param {string} props.recipe.difficulty - Difficulté de la recette.
 * @param {Function} props.onClick - Fonction appelée lors du clic sur la carte, reçoit la recette en paramètre.
 *
 * @returns {JSX.Element} Carte de recette stylisée et interactive.
 */
const RecipeCard = ({ recipe, onClick }) => (
  <div
    className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer"
    onClick={() => onClick(recipe)}
  >
    {/* Image principale de la recette */}
    <img
      src={recipe.image}
      alt={recipe.title}
      className="w-full h-56 object-cover rounded-t-xl"
      onError={(e) =>
        // Remplace l'image si l'URL est invalide ou l'image introuvable
        (e.target.src = `https://placehold.co/556x370/F3F4F6/000000?text=${encodeURIComponent(recipe.title)}`)
      }
    />

    {/* Contenu texte : titre et informations complémentaires */}
    <div className="p-4">
      <h3 className="text-xl font-semibold truncate">{recipe.title}</h3>
      <p className="text-sm text-gray-500">
        {recipe.readyInMinutes} mins | {recipe.difficulty}
      </p>
    </div>
  </div>
);

// Optimisation : React.memo empêche les rerenders inutiles si les props ne changent pas
export default React.memo(RecipeCard);
