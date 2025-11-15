// components/CategoryButton.jsx
import React from "react";

/**
 * Bouton représentant une catégorie.
 *
 * @param {Object} props - Propriétés du composant.
 * @param {string} props.label - Texte affiché sur le bouton (nom de la catégorie).
 * @param {boolean} props.isSelected - Indique si la catégorie est actuellement sélectionnée.
 * @param {Function} props.onClick - Fonction appelée lorsqu'on clique sur le bouton.
 * 
 * @returns {JSX.Element} Un bouton stylisé selon son état (sélectionné ou non).
 */
const CategoryButton = ({ label, isSelected, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 rounded-full text-sm font-medium transition
      ${isSelected 
        ? "bg-green-500 text-white" 
        : "bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600"
      }`}
  >
    {label}
  </button>
);

// Utilisation de React.memo pour éviter les rerenders inutiles si les props ne changent pas
export default React.memo(CategoryButton);
