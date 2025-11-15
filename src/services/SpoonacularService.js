// services/SpoonacularService.js

// Clé API Spoonacular et URL de base pour les requêtes
const API_KEY = "f02a656554be4ede8f9dffd53471372e";
const BASE_URL = "https://api.spoonacular.com/recipes/complexSearch";

/**
 * Fonction utilitaire pour enrichir les données d'une recette.
 *
 * Comme certaines données peuvent manquer dans l'API (temps de préparation, difficulté, titre),
 * cette fonction ajoute des valeurs par défaut ou simulées.
 *
 * @param {Object} recipe - La recette brute renvoyée par l'API
 * @param {number} index - L'index de la recette dans le tableau pour rotation des valeurs simulées
 * @returns {Object} Recette enrichie avec : readyInMinutes, difficulty et title
 */
const enhanceRecipeData = (recipe, index) => {
  const times = [30, 45, 10, 25, 60, 20, 35, 30]; // temps simulés
  const difficulties = ['Easy', 'Medium', 'Easy', 'Medium', 'Medium', 'Easy', 'Medium', 'Easy']; // difficultés simulées

  // Choisir un index basé sur l'ID si disponible, sinon sur l'index
  const i = recipe.id ? recipe.id % 8 : index % 8;

  return {
    ...recipe,
    readyInMinutes: recipe.readyInMinutes || times[i],
    difficulty: recipe.difficulty || difficulties[i],
    title: recipe.title || "Untitled Recipe"
  };
};

/**
 * Service principal pour récupérer des recettes depuis l'API Spoonacular.
 * Gère les erreurs, retry exponentiel et enrichissement des données.
 *
 * @param {Object} params - Paramètres supplémentaires pour la requête (ex: query, cuisine, type)
 * @param {number} maxRetries - Nombre maximum de tentatives en cas d'erreur (par défaut 3)
 * @returns {Promise<Array>} Tableau de recettes enrichies
 *
 * @throws {Error} Si toutes les tentatives échouent ou si l'API retourne une erreur
 */
export const SpoonacularService = async (params = {}, maxRetries = 3) => {
  let lastError = null;

  // Paramètres par défaut pour l'API
  const defaultParams = {
    apiKey: API_KEY,
    number: 8,                // nombre de recettes à récupérer
    addRecipeInformation: true // inclure les détails complets de la recette
  };

  // Fusionner les paramètres fournis avec les paramètres par défaut
  const queryParams = new URLSearchParams({ ...defaultParams, ...params }).toString();
  const url = `${BASE_URL}?${queryParams}`;

  // Boucle de retry exponentiel
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(url);

      // Gestion des erreurs spécifiques
      if (response.status === 402) throw new Error("Quota API dépassé ou clé invalide.");
      if (!response.ok) throw new Error(`Erreur HTTP: ${response.status}`);

      // Récupérer les données JSON
      const data = await response.json();

      // Enrichir chaque recette et retourner le tableau
      return data.results.map((recipe, index) => enhanceRecipeData(recipe, index));

    } catch (e) {
      lastError = e;

      // Si ce n'est pas la dernière tentative, attendre avant de réessayer (retry exponentiel)
      if (attempt < maxRetries - 1) {
        const waitTime = Math.pow(2, attempt) * 1000; // 1s, 2s, 4s...
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }

  // Si toutes les tentatives échouent, lancer l'erreur finale
  throw new Error(lastError?.message || "Échec de la récupération des recettes.");
};
