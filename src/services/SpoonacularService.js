import React, { useState, useEffect, useCallback, useMemo } from 'react';

// ===============================================
// --- FICHIER 1 : Configuration et Service API ---
// Nom du Fichier Réel Simulé: src/services/SpoonacularService.js
// ===============================================

// REMPLACER CECI avec votre clé d'API Spoonacular
const API_KEY = "f02a656554be4ede8f9dffd53471372e";
const BASE_URL = "https://api.spoonacular.com/recipes/complexSearch";

/**
 * Fonction pour ajouter des données de présentation (temps et difficulté) 
 * aux résultats bruts de l'API.
 */
const enhanceRecipeData = (recipe, index) => {
  const times = [30, 45, 10, 25, 60, 20, 35, 30];
  const difficulties = ['Easy', 'Medium', 'Easy', 'Medium', 'Medium', 'Easy', 'Medium', 'Easy'];
  
  const i = recipe.id ? recipe.id % 8 : index % 8;

  return {
    ...recipe,
    readyInMinutes: recipe.readyInMinutes || times[i],
    difficulty: difficulties[i],
    title: recipe.title || "Untitled Recipe"
  };
};

/**
 * Service pour la récupération des recettes.
 * Simule l'export de la fonction 'SpoonacularService'.
 */
const SpoonacularService = async (params, maxRetries = 3) => {
    let lastError = null;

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
                throw new Error("API Quota Exceeded or Invalid Key. Please check your Spoonacular API usage.");
            }
            
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }

            const data = await response.json();
            
            return data.results.map((recipe, index) => enhanceRecipeData(recipe, index));

        } catch (e) {
            lastError = e;
            console.error(`Attempt ${attempt + 1} failed:`, e);
            if (attempt < maxRetries - 1) {
                const delay = Math.pow(2, attempt) * 1000 + Math.random() * 500;
                await new Promise(resolve => setTimeout(resolve, delay));
            }
        }
    }
    throw new Error(lastError.message || "Failed to fetch recipes after multiple attempts.");
};


// ===============================================
// --- FICHIER 2 : Composants UI ---
// Nom du Fichier Réel Simulé: src/components/RecipeCard.jsx
// ===============================================

/**
 * Composant Carte de Recette (Recipe Card).
 * Simule l'export du composant 'RecipeCard'.
 */
const RecipeCard = React.memo(({ recipe }) => (
  <div 
    className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer transform hover:scale-[1.02] active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-green-400"
    role="button"
    tabIndex="0"
    onClick={() => console.log('Recipe clicked:', recipe.title)}
  >
    {/* Recipe Image */}
    <div className="h-56 w-full bg-gray-200 overflow-hidden">
        <img 
            src={recipe.image}
            alt={recipe.title} 
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            // Image Fallback
            onError={(e) => {
                e.target.onerror = null; 
                e.target.src = `https://placehold.co/556x370/F3F4F6/000000?text=${encodeURIComponent(recipe.title.substring(0, 30))}`;
            }}
        />
    </div>

    {/* Recipe Info */}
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

// Nom du Fichier Réel Simulé: src/components/CategoryButton.jsx
/**
 * Composant Bouton de Catégorie (Category Button).
 * Simule l'export du composant 'CategoryButton'.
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


// ===============================================
// --- FICHIER 3 : Application Principale ---
// Nom du Fichier Réel Simulé: src/App.jsx
// ===============================================

export default function App() {
  const [recipes, setRecipes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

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

  // Logic to load recipes, utilizing the SpoonacularService (Simulated Import)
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

  useEffect(() => {
    const params = {
      ...currentCategory.params,
      ...(searchQuery ? { query: searchQuery } : {})
    };
    loadRecipes(params);
  }, [selectedCategory, searchQuery, currentCategory.params, loadRecipes]);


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
      <header className="flex items-center justify-between border-b border-gray-100 pb-4 mb-8">
        <div className="flex items-center space-x-2">
          <svg className="w-7 h-7 text-green-600" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm-1 15h2v-2h-2v2zm1-4c1.657 0 3-1.343 3-3V7c0-1.657-1.343-3-3-3S9 5.343 9 7v3c0 1.657 1.343 3 3 3z"/></svg>
          <h1 className="text-2xl font-bold text-green-600">RecipeFinder</h1>
        </div>

        {/* Search Input */}
        <form onSubmit={handleSearch} className="flex items-center relative w-1/3 max-w-md mx-4">
          <input
            type="search"
            name="search"
            placeholder="Search for recipes..."
            defaultValue={searchQuery}
            className="w-full pl-10 pr-4 py-2 rounded-full border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 transition shadow-sm"
          />
          <button type="submit" aria-label="Search" className="absolute left-3 text-gray-400 hover:text-green-500">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </button>
        </form>

        {/* User Icons */}
        <div className="flex items-center space-x-4">
          <svg className="w-6 h-6 text-gray-500 hover:text-green-500 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"/></svg>
          <svg className="w-6 h-6 text-gray-500 hover:text-green-500 cursor-pointer" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
        </div>
      </header>
      
      {/* Page Content */}
      <main>
        <h2 className="text-3xl font-extrabold text-gray-800 mb-6">
          {searchQuery ? `Search Results for "${searchQuery}"` : 'Featured Recipes'}
        </h2>

        {/* Category Filters (Uses CategoryButton) */}
        <div className="flex flex-wrap gap-3 mb-10 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <CategoryButton
              key={cat.label}
              label={cat.label}
              isSelected={selectedCategory === cat.label && !searchQuery}
              onClick={() => {
                setSelectedCategory(cat.label);
                setSearchQuery(''); 
              }}
            />
          ))}
        </div>

        {/* Loading, Error & Results */}
        {loading && (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-green-500 mx-auto mb-4"></div>
            <p className="text-lg text-gray-600 font-medium">Loading delicious recipes...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md shadow-md" role="alert">
            <strong className="font-bold">API Error: </strong>
            <span className="block sm:inline">{error}</span>
            <p className="text-sm mt-1">
                Please ensure your Spoonacular API key is active and has available quota.
            </p>
          </div>
        )}

        {/* Recipe Grid (Uses RecipeCard) */}
        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {recipes.length > 0 ? (
              recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))
            ) : (
              <p className="col-span-full text-center py-10 text-xl text-gray-500">
                No recipes found for the current selection or search query. Try "Mexican" or "vegan".
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
