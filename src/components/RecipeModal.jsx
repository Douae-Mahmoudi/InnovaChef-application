// components/RecipeModal.jsx
import React, { useEffect, useCallback } from "react";

/**
 * Composant modal affichant les détails d'une recette.
 *
 * Permet de visualiser le titre, le temps de préparation, la difficulté,
 * les ingrédients et les instructions d'une recette. Le modal peut être fermé
 * en cliquant en dehors du contenu, sur le bouton de fermeture ou en appuyant sur Échap.
 *
 * @param {Object} props - Propriétés du composant.
 * @param {Object} props.recipe - Données de la recette.
 * @param {string} props.recipe.title - Titre de la recette.
 * @param {number} props.recipe.readyInMinutes - Temps de préparation en minutes.
 * @param {string} props.recipe.difficulty - Difficulté de la recette.
 * @param {Array} props.recipe.ingredients - Liste des ingrédients de la recette.
 * @param {Array} props.recipe.instructions - Liste des étapes de préparation.
 * @param {Function} props.onClose - Fonction appelée pour fermer le modal.
 *
 * @returns {JSX.Element|null} Modal de recette ou null si aucune recette sélectionnée.
 */
const RecipeModal = ({ recipe, onClose }) => {
  // Callback pour fermer le modal lorsqu'on appuie sur la touche Échap
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") onClose();
    },
    [onClose]
  );

  // Ajout et suppression de l'écouteur d'événement keydown
  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // Si aucune recette sélectionnée, ne rien afficher
  if (!recipe) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-60 flex items-start justify-center p-4 z-50"
      onClick={onClose} // Ferme le modal si l'utilisateur clique en dehors du contenu
    >
      <div
        className="bg-white rounded-xl max-w-4xl w-full p-6 overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()} // Empêche la propagation du clic pour ne pas fermer le modal
      >
        {/* Bouton de fermeture */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-xl font-bold text-gray-600 hover:text-red-500 transition"
        >
          ✕
        </button>

        {/* Informations principales */}
        <h2 className="text-2xl font-bold text-green-700 mb-2">{recipe.title}</h2>
        <p className="text-gray-600">
          {recipe.readyInMinutes} mins | {recipe.difficulty}
        </p>

        {/* Liste des ingrédients */}
        <h3 className="mt-4 font-semibold">Ingrédients</h3>
        <ul className="list-disc list-inside">
          {recipe.ingredients?.map((i, idx) => (
            <li key={idx}>
              {i.amount} {i.unit} {i.name}
            </li>
          ))}
        </ul>

        {/* Liste des instructions */}
        <h3 className="mt-4 font-semibold">Instructions</h3>
        <ol className="list-decimal list-inside space-y-1">
          {recipe.instructions?.map((step, idx) => (
            <li key={idx}>{step}</li>
          ))}
        </ol>
      </div>
    </div>
  );
};

// Optimisation : React.memo empêche les rerenders inutiles si les props ne changent pas
export default React.memo(RecipeModal);
