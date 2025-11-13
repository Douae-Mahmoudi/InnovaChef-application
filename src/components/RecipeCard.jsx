import React, { useState, useEffect, useCallback, useMemo } from 'react';

// ===============================================
// --- FICHIER 1 : Configuration et Service API ---
// ===============================================

// REMPLACER CECI avec votre clé d'API Spoonacular
const API_KEY = "1d1cba33960d4336ab980f1893542d67";
const BASE_URL = "https://api.spoonacular.com/recipes/complexSearch";

/**
 * Fonction pour ajouter des données de présentation (temps et difficulté) 
 * aux résultats bruts de l'API.
 * @param {object} recipe - Recette brute de l'API.
 * @param {number} index - Index de la recette.
 * @returns {object} Recette enrichie.
 */
const enhanceRecipeData = (recipe, index) => {
  // Simule des données non fournies par l'endpoint de recherche complexe de base
  const times = [30, 45, 10, 25, 60, 20, 35, 30];
  const difficulties = ['Easy', 'Medium', 'Easy', 'Medium', 'Medium', 'Easy', 'Medium', 'Easy'];
  
  const i = recipe.id ? recipe.id % 8 : index % 8;

  // Données d'ingrédients simulées DÉTAILLÉES (avec nom, quantité, unité)
  const mockIngredients = [
    { name: "Poulet émincé", amount: 200, unit: "g" },
    { name: "Huile d'olive", amount: 1, unit: "cuillère à soupe" },
    { name: "Oignon haché", amount: 1, unit: "unité" },
    { name: "Ail émincé", amount: 2, unit: "gousses" },
    { name: "Tomates concassées", amount: 400, unit: "g" },
    { name: "Crème fraîche", amount: 100, unit: "ml" },
    { name: "Basilic frais", amount: 1, unit: "poignée" }
  ];
  
  const mockInstructions = [
    "Faire chauffer l'huile d'olive dans une poêle.",
    "Ajouter l'oignon et l'ail, et faire revenir jusqu'à ce qu'ils soient tendres.",
    "Ajouter le poulet et cuire jusqu'à ce qu'il soit doré.",
    "Incorporer les tomates concassées et laisser mijoter pendant 10 minutes.",
    "Ajouter la crème fraîche, assaisonner avec du sel, du poivre et du basilic, puis servir chaud."
  ];

  return {
    ...recipe,
    readyInMinutes: recipe.readyInMinutes || times[i],
    difficulty: difficulties[i],
    title: recipe.title || "Untitled Recipe",
    // Données simulées pour les détails de la modale
    ingredients: mockIngredients,
    instructions: mockInstructions,
    // Note: Pour une API réelle, ces données seraient récupérées via un appel à /recipes/{id}/information
  };
};

/**
 * Service pour la récupération des recettes depuis Spoonacular.
 * @param {object} params - Paramètres de recherche.
 * @param {number} maxRetries - Nombre maximum de tentatives en cas d'échec.
 * @returns {Promise<Array<object>>} Liste de recettes.
 */
const SpoonacularService = async (params, maxRetries = 3) => {
    let lastError = null;

    if (API_KEY === "f02a656554be4ede8f9dffd53471372e") {
        // Retourne des données simulées si la clé n'est pas configurée
        // console.warn("API Key non configurée. Utilisation des données simulées.");
        const mockResults = [
            { id: 101, title: "Salade César Royale", image: "https://placehold.co/556x370/34D399/FFFFFF?text=Recette+1" },
            { id: 102, title: "Curry Végétarien Express", image: "https://placehold.co/556x370/10B981/FFFFFF?text=Recette+2" },
            { id: 103, title: "Pâtes crémeuses à l'ail", image: "https://placehold.co/556x370/059669/FFFFFF?text=Recette+3" },
            { id: 104, title: "Tarte aux pommes rustique", image: "https://placehold.co/556x370/047857/FFFFFF?text=Recette+4" },
            { id: 105, title: "Soupe de lentilles d'hiver", image: "https://placehold.co/556x370/065F46/FFFFFF?text=Recette+5" },
        ];
        return mockResults.map((recipe, index) => enhanceRecipeData(recipe, index));
    }

    const defaultParams = {
        apiKey: API_KEY,
        number: 8, 
        addRecipeInformation: true, 
    };

    const queryParams = new URLSearchParams({
      ...defaultParams,
      ...params,
    }).toString();

    const url = `${BASE_URL}?${queryParams}`;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const response = await fetch(url);
            
            if (response.status === 402) {
                throw new Error("Quota API dépassé ou clé invalide. Veuillez vérifier votre clé Spoonacular.");
            }
            
            if (!response.ok) {
                throw new Error(`Erreur HTTP! Statut: ${response.status}`);
            }

            const data = await response.json();
            
            if (!data.results || !Array.isArray(data.results)) {
                return []; 
            }
            
            return data.results.map((recipe, index) => enhanceRecipeData(recipe, index));

        } catch (e) {
            lastError = e;
            console.error(`Tentative ${attempt + 1} échouée:`, e);
            if (attempt < maxRetries - 1) {
                const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    throw new Error(lastError.message || "Échec de la récupération des recettes après plusieurs tentatives.");
};


// ===============================================
// --- FICHIER 2 : Composants UI ---
// ===============================================

/**
 * Composant Carte de Recette (Recipe Card).
 */
const RecipeCard = React.memo(({ recipe, onClick }) => (
  <div 
    className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-green-400"
    role="button"
    tabIndex="0"
    onClick={() => onClick(recipe)} // Appel du gestionnaire de clic pour ouvrir la modale
  >
    {/* Image de la Recette */}
    <div className="h-56 w-full bg-gray-200 overflow-hidden">
        <img 
            src={recipe.image}
            alt={recipe.title} 
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            onError={(e) => {
                e.target.onerror = null; 
                e.target.src = `https://placehold.co/556x370/F3F4F6/000000?text=${encodeURIComponent(recipe.title.substring(0, 30))}`;
            }}
        />
    </div>

    {/* Informations sur la Recette */}
    <div className="p-4">
      <h3 className="text-xl font-semibold text-gray-800 mb-1 truncate">
        {recipe.title}
      </h3>
      <p className="text-sm text-gray-500 font-medium">
        {recipe.readyInMinutes} mins | {recipe.difficulty}
      </p>
    </div>
  </div>
));

/**
 * Composant Bouton de Catégorie (Category Button).
 */
const CategoryButton = ({ label, isSelected, onClick }) => (
  <button
    onClick={onClick}
    className={`
      px-4 py-2 text-sm font-medium rounded-full transition-colors duration-200 
      ${isSelected 
        ? 'bg-green-500 text-white shadow-md' 
        : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600'
      }
      active:scale-95 whitespace-nowrap
    `}
  >
    {label}
  </button>
);

/**
 * Composant Modale de Détails de Recette (Recipe Modal).
 */
const RecipeModal = ({ recipe, onClose }) => {
    // Si aucune recette n'est sélectionnée, la modale n'est pas affichée
    if (!recipe) return null;

    // Fonction d'assistance pour formater l'ingrédient
    const formatIngredient = (ing) => {
        if (typeof ing === 'string') return ing; // Fallback pour les vieilles données
        
        const amountDisplay = ing.amount ? (
            <span className="font-semibold text-green-700 mr-1">
                {ing.amount} {ing.unit || ''} 
            </span>
        ) : '';
        
        return (
            <>
                {amountDisplay}
                <span className="text-gray-700">{ing.name}</span>
            </>
        );
    };

    // Gestionnaire pour fermer la modale avec la touche Echap
    const handleKeyDown = useCallback((event) => {
        if (event.key === 'Escape') {
            onClose();
        }
    }, [onClose]);

    // Ajoute/retire l'écouteur d'événement pour la touche Echap
    useEffect(() => {
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [handleKeyDown]);


    return (
        // Overlay pour masquer l'arrière-plan
        <div 
            className="fixed inset-0 bg-black bg-opacity-60 flex items-start justify-center p-4 sm:p-8 z-50 overflow-y-auto"
            onClick={onClose} // Fermer en cliquant sur l'overlay
        >
            {/* Conteneur de la Modale */}
            <div 
                className="bg-white rounded-xl shadow-2xl max-w-4xl w-full my-8 max-h-[90vh] overflow-y-auto transform transition-all duration-300 scale-100 relative"
                onClick={(e) => e.stopPropagation()} // Empêcher la fermeture en cliquant dans la modale
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
            >
                {/* Bouton de Fermeture */}
                <button
                    onClick={onClose}
                    className="absolute top-3 right-3 text-gray-700 hover:text-red-500 z-10 p-2 rounded-full bg-white shadow-lg transition-colors duration-200 focus:outline-none focus:ring-4 focus:ring-red-300"
                    aria-label="Fermer les détails de la recette"
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>

                {/* Contenu de la Modale */}
                <div className="grid grid-cols-1 lg:grid-cols-2">
                    {/* Colonne Image */}
                    <div className="h-64 lg:h-auto bg-gray-200 overflow-hidden rounded-t-xl lg:rounded-l-xl lg:rounded-tr-none">
                        <img 
                            src={recipe.image} 
                            alt={`Image de ${recipe.title}`} 
                            className="w-full h-full object-cover"
                            onError={(e) => {
                                e.target.onerror = null; 
                                e.target.src = `https://placehold.co/800x600/F3F4F6/000000?text=${encodeURIComponent(recipe.title)}`;
                            }}
                        />
                    </div>

                    {/* Colonne Détails */}
                    <div className="p-6 md:p-8">
                        <h2 id="modal-title" className="text-3xl font-extrabold text-green-700 mb-2">{recipe.title}</h2>
                        
                        {/* Temps et Difficulté */}
                        <div className="flex items-center space-x-4 mb-6 text-gray-600">
                            <span className="flex items-center text-sm font-medium">
                                <svg className="w-5 h-5 mr-1 text-green-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm0-18c4.418 0 8 3.582 8 8s-3.582 8-8 8-8-3.582-8-8 3.582-8 8-8zM13 11V6h-2v6h5v-2h-3z"/></svg>
                                {recipe.readyInMinutes} mins
                            </span>
                            <span className="flex items-center text-sm font-medium">
                                <svg className="w-5 h-5 mr-1 text-green-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>
                                {recipe.difficulty}
                            </span>
                        </div>

                        {/* Section Ingrédients (avec Titre, Quantité, Unité) */}
                        <h3 className="text-xl font-bold text-gray-800 mb-3 border-b pb-1">Ingrédients</h3>
                        <ul className="list-disc list-inside text-gray-700 mb-6 space-y-1 text-sm">
                            {recipe.ingredients && recipe.ingredients.map((ing, idx) => (
                                <li key={idx} className="hover:text-green-600 transition duration-150 pl-2">
                                    {formatIngredient(ing)}
                                </li>
                            ))}
                        </ul>

                        {/* Section Instructions */}
                        <h3 className="text-xl font-bold text-gray-800 mb-3 border-b pb-1">Instructions</h3>
                        <ol className="list-decimal list-inside text-gray-700 space-y-2 text-sm">
                            {recipe.instructions && recipe.instructions.map((inst, idx) => (
                                <li key={idx} className="pb-1">
                                    <strong className="text-green-600">Étape {idx + 1}:</strong> {inst}
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </div>
        </div>
    );
};


// ===============================================
// --- FICHIER 3 : Application Principale ---
// ===============================================

export default function App() {
  // 1. État de l'application
  const [recipes, setRecipes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // État pour la modale
  const [selectedRecipe, setSelectedRecipe] = useState(null); 

  // 2. Définition des catégories et de leurs paramètres API associés
  const categories = useMemo(() => [
    { label: 'All', params: { sort: 'random' } },
    { label: 'Quick & Easy', params: { maxReadyTime: 40, sort: 'time' } },
    { label: 'Vegetarian', params: { diet: 'vegetarian' } },
    { label: 'Desserts', params: { type: 'dessert' } },
    { label: 'Healthy', params: { minCalories: 200, maxCalories: 400, sort: 'healthiness' } },
    { label: 'Chicken', params: { query: 'chicken', type: 'main course' } },
    { label: 'Pasta', params: { query: 'pasta', type: 'main course' } },
  ], []);

  const currentCategory = categories.find(c => c.label === selectedCategory) || categories[0];

  // 3. Logique de chargement des recettes (utilise le service)
  const loadRecipes = useCallback(async (params) => {
    setLoading(true);
    setError(null);
    try {
        const fetchedRecipes = await SpoonacularService(params);
        setRecipes(fetchedRecipes);
    } catch (e) {
        setError(e.message);
        setRecipes([]);
    } finally {
        setLoading(false);
    }
  }, []);

  // 4. Effet de chargement initial et changement de filtre/recherche
  useEffect(() => {
    const params = {
      ...currentCategory.params,
      ...(searchQuery ? { query: searchQuery } : {})
    };
    loadRecipes(params);
  }, [selectedCategory, searchQuery, currentCategory.params, loadRecipes]);


  // 5. Gestion de la soumission du formulaire de recherche
  const handleSearch = (event) => {
    event.preventDefault();
    const input = event.target.elements.search.value.trim();
    if (input) {
        setSearchQuery(input);
        setSelectedCategory('All'); 
    } else if (searchQuery) {
        setSearchQuery('');
    }
  };


  // --- RENDER ---

  return (
    <div className="min-h-screen bg-gray-50 font-sans p-4 md:p-8">
      {/* Header / Navigation Bar */}
      <header className="flex flex-col md:flex-row items-center justify-between border-b border-gray-100 pb-4 mb-8 space-y-4 md:space-y-0">
        
        <div className="flex items-center space-x-2">
          <svg className="w-7 h-7 text-green-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm-1 15h2v-2h-2v2zm1-4c1.657 0 3-1.343 3-3V7c0-1.657-1.343-3-3-3S9 5.343 9 7v3c0 1.657 1.343 3 3 3z"/></svg>
          <h1 className="text-2xl font-bold text-green-600">RecipeFinder</h1>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearch} className="flex items-center relative w-full md:w-1/3 max-w-md">
          <input
            type="search"
            name="search"
            placeholder="Rechercher des recettes..."
            defaultValue={searchQuery}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 transition shadow-sm"
          />
          <button type="submit" aria-label="Rechercher" className="absolute left-3 text-gray-400 hover:text-green-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </button>
        </form>

        {/* User Icons */}
        <div className="flex items-center space-x-4 hidden md:flex">
          <svg className="w-6 h-6 text-gray-500 hover:text-green-500 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>
          <svg className="w-6 h-6 text-gray-500 hover:text-green-500 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        </div>
      </header>
      
      {/* Page Content */}
      <main>
        <h2 className="text-3xl font-extrabold text-gray-800 mb-6">
          {searchQuery ? `Résultats de recherche pour "${searchQuery}"` : 'Recettes à la une'}
        </h2>

        {/* Category Filters (Uses CategoryButton) */}
        <div className="flex flex-wrap gap-3 mb-10 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <CategoryButton
              key={cat.label}
              label={cat.label}
              // Un bouton de catégorie est sélectionné seulement si aucune recherche n'est active
              isSelected={selectedCategory === cat.label && !searchQuery}
              onClick={() => {
                setSelectedCategory(cat.label);
                setSearchQuery(''); // Réinitialiser la recherche
              }}
            />
          ))}
        </div>

        {/* Loading, Error & Results */}
        {loading && (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-500 mx-auto mb-4"></div>
            <p className="text-lg text-gray-600 font-medium">Chargement de délicieuses recettes...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md" role="alert">
            <strong className="font-bold">Erreur API: </strong>
            <span className="block sm:inline">{error}</span>
          </div>
        )}

        {/* Recipe Grid (Uses RecipeCard) */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {recipes.length > 0 ? (
              recipes.map((recipe) => (
                <RecipeCard 
                    key={recipe.id} 
                    recipe={recipe} 
                    onClick={setSelectedRecipe} // Fonction pour ouvrir la modale
                />
              ))
            ) : (
              <p className="col-span-full text-center py-10 text-xl text-gray-500">
                {API_KEY === "f02a656554be4ede8f9dffd53471372e"
                 ? "Utilisation de recettes simulées. Remplacez la clé API pour de vraies données."
                 : "Aucune recette trouvée pour la sélection actuelle ou la recherche."
                }
              </p>
            )}
          </div>
        )}
      </main>

      {/* Modale de Détails (Utilise RecipeModal) */}
      <RecipeModal 
        recipe={selectedRecipe} 
        onClose={() => setSelectedRecipe(null)} // Fonction pour fermer la modale
      />
    </div>
  );
}
