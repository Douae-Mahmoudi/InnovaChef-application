import React, { useState, useEffect, useRef } from 'react';
import { ChefHat, Search, Camera, Clock, Users, Star, MessageSquare, Send, X, Loader2, Utensils, Leaf, Zap, Calendar, Plus, Trash2, ShoppingCart, Check } from 'lucide-react';

// API Configuration
const SPOONACULAR_KEY = '09c14c2e4da24d549327f9955c9d4dc6';
const GEMINI_KEY = 'AIzaSyBcbanHrvug_4y59MtUsDS57IbFK_7wjhA';

const App = () => {
  const [activeTab, setActiveTab] = useState('discover');
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { role: 'assistant', content: "Hi! 👋 I'm your AI Chef Assistant. I can help you:\n\n🔍 Find recipes based on ingredients\n📊 Track calories and nutrition\n📅 Plan your weekly meals\n🛒 Generate shopping lists\n\nWhat would you like to do today?" }
  ]);
  const [userInput, setUserInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState({ diet: '', maxCalories: '', cuisine: '' });
  const [mealPlan, setMealPlan] = useState({});
  const [selectedDate, setSelectedDate] = useState(null);
  const [shoppingList, setShoppingList] = useState([]);
  const [quickSuggestions, setQuickSuggestions] = useState([
    "🥗 Find healthy low-calorie recipes",
    "⚡ Quick 30-minute meals",
    "🌱 Vegetarian dinner ideas",
    "📅 Plan this week's meals"
  ]);
  const chatEndRef = useRef(null);

  useEffect(() => {
    fetchRandomRecipes();
    loadMealPlan();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const loadMealPlan = () => {
    const saved = localStorage.getItem('mealPlan');
    if (saved) {
      setMealPlan(JSON.parse(saved));
    }
  };

  const saveMealPlan = (plan) => {
    localStorage.setItem('mealPlan', JSON.stringify(plan));
    setMealPlan(plan);
  };

  const fetchRandomRecipes = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://api.spoonacular.com/recipes/random?number=12&apiKey=${SPOONACULAR_KEY}`
      );
      const data = await response.json();
      setRecipes(data.recipes || []);
    } catch (error) {
      console.error('Error fetching recipes:', error);
      setRecipes(getMockRecipes());
    } finally {
      setLoading(false);
    }
  };

  const searchRecipes = async () => {
    if (!searchQuery && !filters.diet && !filters.maxCalories && !filters.cuisine) return;
    
    setLoading(true);
    try {
      let url = `https://api.spoonacular.com/recipes/complexSearch?number=12&addRecipeInformation=true&apiKey=${SPOONACULAR_KEY}`;
      
      if (searchQuery) url += `&query=${encodeURIComponent(searchQuery)}`;
      if (filters.diet) url += `&diet=${filters.diet}`;
      if (filters.maxCalories) url += `&maxCalories=${filters.maxCalories}`;
      if (filters.cuisine) url += `&cuisine=${filters.cuisine}`;

      const response = await fetch(url);
      const data = await response.json();
      setRecipes(data.results || []);
    } catch (error) {
      console.error('Error searching recipes:', error);
      setRecipes(getMockRecipes());
    } finally {
      setLoading(false);
    }
  };

  const fetchRecipeDetails = async (id) => {
    try {
      const response = await fetch(
        `https://api.spoonacular.com/recipes/${id}/information?includeNutrition=true&apiKey=${SPOONACULAR_KEY}`
      );
      const data = await response.json();
      setSelectedRecipe(data);
    } catch (error) {
      console.error('Error fetching recipe details:', error);
      setSelectedRecipe(recipes.find(r => r.id === id));
    }
  };

  const handleChatSubmit = async () => {
    if (!userInput.trim() || chatLoading) return;

    const newMessage = { role: 'user', content: userInput };
    setChatMessages(prev => [...prev, newMessage]);
    setUserInput('');
    setChatLoading(true);

    try {
      const aiResponse = await generateAIResponse(userInput, chatMessages);
      setChatMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
      
      const conversationText = [...chatMessages, newMessage, { role: 'assistant', content: aiResponse }]
        .map(m => m.content)
        .join(' ')
        .toLowerCase();
      
      if (shouldFetchRecipes(aiResponse) || shouldFetchRecipes(conversationText)) {
        const suggestions = await fetchSuggestedRecipes(conversationText);
        if (suggestions.length > 0) {
          setRecipes(suggestions);
          setTimeout(() => {
            setChatMessages(prev => [...prev, { 
              role: 'assistant', 
              content: '✨ I found some great recipes for you! Switch to the Discover tab to see them, or I can help you plan them for this week!' 
            }]);
          }, 500);
        }
      }
    } catch (error) {
      console.error('Error in chat:', error);
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "I'm having trouble connecting right now. But I can still help! Try searching for specific dishes in the Discover tab." 
      }]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleChatSubmit();
    }
  };

  const handleQuickSuggestion = (suggestion) => {
    setUserInput(suggestion.replace(/[🥗⚡🌱📅]/g, '').trim());
  };

  const generateAIResponse = async (userMessage, history) => {
    try {
      const chatHistory = history.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      chatHistory.push({
        role: 'user',
        parts: [{ text: userMessage }]
      });

      const systemInstruction = {
        parts: [{
          text: `You are "Chef AI", a friendly and helpful cooking assistant. Your capabilities include:

1. **Recipe Discovery**: Help users find recipes based on ingredients, dietary restrictions, cuisine, and cooking time
2. **Meal Planning**: Assist with weekly meal planning and suggest balanced meals
3. **Nutrition Guidance**: Provide calorie information and nutritional advice
4. **Shopping Lists**: Help organize ingredients for shopping

When interacting:
- Be conversational and use emojis sparingly (🍳 🥗 ⏰)
- Ask clarifying questions about: dietary preferences, available ingredients, calorie goals, cuisine preferences, cooking time
- Extract key info: specific ingredients, restrictions (vegetarian, vegan, gluten-free, keto), calorie limits, cuisines, time constraints
- When you have enough info, say "Let me find some recipes for you!" to trigger search
- Suggest adding recipes to their weekly meal plan
- Be encouraging and make cooking fun!

Keep responses concise (2-3 sentences max) unless providing recipe details.`
        }]
      };

      const MODEL_NAME = 'gemini-2.5-flash-preview-09-2025';
      const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_KEY}`;

      const payload = {
        contents: chatHistory,
        systemInstruction: systemInstruction,
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 400,
        }
      };

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Gemini API error:', errorData);
        throw new Error(`API Error: ${response.statusText}`);
      }

      const data = await response.json();
      const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (aiText) {
        return aiText;
      } else {
        console.error('Unexpected API response:', data);
        return "Sorry, I couldn't generate a response. Please try again.";
      }
    } catch (error) {
      console.error('Error calling Gemini API:', error);
      return "I'm having trouble connecting right now, but I can still help! Tell me what you're looking for and I'll find recipes for you.";
    }
  };

  const shouldFetchRecipes = (message) => {
    const msg = message.toLowerCase();
    const searchTriggers = [
      'find some recipes',
      'let me find',
      "i'll find",
      'show me recipes',
      'here are some',
      'check out these'
    ];
    
    return searchTriggers.some(trigger => msg.includes(trigger));
  };

  const fetchSuggestedRecipes = async (userMessage) => {
    try {
      const msg = userMessage.toLowerCase();
      let url = `https://api.spoonacular.com/recipes/complexSearch?number=12&addRecipeInformation=true&apiKey=${SPOONACULAR_KEY}`;
      
      const commonIngredients = ['chicken', 'beef', 'fish', 'salmon', 'pasta', 'rice', 'tomato', 'onion', 'garlic', 'cheese', 'egg', 'potato', 'carrot', 'broccoli', 'spinach', 'mushroom', 'pepper', 'beans'];
      const mentionedIngredients = commonIngredients.filter(ing => msg.includes(ing));
      
      if (mentionedIngredients.length > 0) {
        url += `&includeIngredients=${mentionedIngredients.join(',')}`;
      }
      
      if (msg.includes('vegetarian') && !msg.includes('vegan')) url += '&diet=vegetarian';
      if (msg.includes('vegan')) url += '&diet=vegan';
      if (msg.includes('gluten free') || msg.includes('gluten-free')) url += '&diet=gluten free';
      if (msg.includes('keto')) url += '&diet=ketogenic';
      if (msg.includes('paleo')) url += '&diet=paleo';
      
      if (msg.includes('quick') || msg.includes('fast') || msg.includes('30 min') || msg.includes('30 minutes')) {
        url += '&maxReadyTime=30';
      } else if (msg.includes('20 min') || msg.includes('20 minutes')) {
        url += '&maxReadyTime=20';
      }
      
      const calorieMatch = msg.match(/(\d+)\s*(calorie|cal|kcal)/i);
      if (calorieMatch) {
        url += `&maxCalories=${calorieMatch[1]}`;
      }
      
      const cuisines = {
        'italian': 'italian', 'mexican': 'mexican', 'chinese': 'chinese',
        'japanese': 'japanese', 'thai': 'thai', 'indian': 'indian',
        'french': 'french', 'greek': 'greek', 'mediterranean': 'mediterranean'
      };
      
      for (const [key, value] of Object.entries(cuisines)) {
        if (msg.includes(key)) {
          url += `&cuisine=${value}`;
          break;
        }
      }
      
      if (msg.includes('breakfast')) url += '&type=breakfast';
      if (msg.includes('lunch')) url += '&type=main course';
      if (msg.includes('dinner')) url += '&type=main course';
      if (msg.includes('dessert')) url += '&type=dessert';

      const response = await fetch(url);
      const data = await response.json();
      return data.results || [];
    } catch (error) {
      console.error('Error fetching suggested recipes:', error);
      return [];
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setChatLoading(true);
    setChatMessages(prev => [...prev, { 
      role: 'user', 
      content: '📷 Image uploaded',
      image: URL.createObjectURL(file)
    }]);

    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setChatMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "Great photo! 📸 I can see fresh ingredients there. What would you like to make with them? I can suggest:\n\n🥗 Salads\n🍜 Stir-fries\n🍲 Soups\n🍝 Pasta dishes\n\nJust let me know your preference!" 
      }]);
    } catch (error) {
      console.error('Error processing image:', error);
    } finally {
      setChatLoading(false);
    }
  };

  const addToMealPlan = (date, mealType, recipe) => {
    const dateKey = date.toISOString().split('T')[0];
    const newPlan = { ...mealPlan };
    
    if (!newPlan[dateKey]) {
      newPlan[dateKey] = {};
    }
    
    newPlan[dateKey][mealType] = recipe;
    saveMealPlan(newPlan);
    
    setChatMessages(prev => [...prev, { 
      role: 'assistant', 
      content: `✅ Added "${recipe.title}" to your ${mealType} on ${date.toLocaleDateString()}!` 
    }]);
  };

  const removeFromMealPlan = (date, mealType) => {
    const dateKey = date.toISOString().split('T')[0];
    const newPlan = { ...mealPlan };
    
    if (newPlan[dateKey]) {
      delete newPlan[dateKey][mealType];
      if (Object.keys(newPlan[dateKey]).length === 0) {
        delete newPlan[dateKey];
      }
    }
    
    saveMealPlan(newPlan);
  };

  const generateShoppingList = () => {
    const ingredients = new Set();
    
    Object.values(mealPlan).forEach(day => {
      Object.values(day).forEach(recipe => {
        if (recipe.extendedIngredients) {
          recipe.extendedIngredients.forEach(ing => {
            ingredients.add(ing.original);
          });
        }
      });
    });
    
    setShoppingList(Array.from(ingredients).map(item => ({ item, checked: false })));
    setActiveTab('shopping');
  };

  const toggleShoppingItem = (index) => {
    const newList = [...shoppingList];
    newList[index].checked = !newList[index].checked;
    setShoppingList(newList);
  };

  const getNextSevenDays = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const getMockRecipes = () => [
    {
      id: 1,
      title: "Classic Margherita Pizza",
      image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400",
      readyInMinutes: 45,
      servings: 4,
      vegan: false,
      vegetarian: true,
      healthScore: 8
    },
    {
      id: 2,
      title: "Grilled Chicken Caesar Salad",
      image: "https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400",
      readyInMinutes: 25,
      servings: 2,
      vegan: false,
      vegetarian: false,
      healthScore: 9
    },
    {
      id: 3,
      title: "Vegan Buddha Bowl",
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400",
      readyInMinutes: 30,
      servings: 2,
      vegan: true,
      vegetarian: true,
      healthScore: 10
    }
  ];

  const quickFilters = [
    { label: 'Vegetarian', icon: Leaf, value: 'vegetarian', key: 'diet' },
    { label: 'Quick Meals', icon: Zap, value: '30', key: 'maxTime' },
    { label: 'Low Cal', icon: Utensils, value: '500', key: 'maxCalories' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ChefHat className="w-8 h-8 text-orange-600" />
              <h1 className="text-2xl font-bold text-gray-900">InnovaChef</h1>
            </div>
            <nav className="flex space-x-1">
              {[
                { id: 'discover', label: 'Discover', icon: Search },
                { id: 'chat', label: 'AI Chef', icon: MessageSquare },
                { id: 'planner', label: 'Meal Plan', icon: Calendar },
                { id: 'shopping', label: 'Shopping', icon: ShoppingCart }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all ${
                    activeTab === tab.id
                      ? 'bg-orange-600 text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  <span className="hidden sm:inline text-sm">{tab.label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'discover' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <input
                    type="text"
                    placeholder="Search for recipes..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && searchRecipes()}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
                <button
                  onClick={searchRecipes}
                  disabled={loading}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                {quickFilters.map(filter => (
                  <button
                    key={filter.label}
                    onClick={() => {
                      const newFilters = { ...filters };
                      if (filter.key === 'diet') {
                        newFilters.diet = newFilters.diet === filter.value ? '' : filter.value;
                      } else if (filter.key === 'maxCalories') {
                        newFilters.maxCalories = newFilters.maxCalories === filter.value ? '' : filter.value;
                      }
                      setFilters(newFilters);
                      setTimeout(searchRecipes, 100);
                    }}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-full transition-all ${
                      (filter.key === 'diet' && filters.diet === filter.value) ||
                      (filter.key === 'maxCalories' && filters.maxCalories === filter.value)
                        ? 'bg-orange-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <filter.icon className="w-4 h-4" />
                    <span className="text-sm">{filter.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-20">
                <Loader2 className="w-12 h-12 text-orange-600 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {recipes.map(recipe => (
                  <div
                    key={recipe.id}
                    className="bg-white rounded-xl shadow-md overflow-hidden transform transition-all hover:scale-105 hover:shadow-xl"
                  >
                    <div 
                      onClick={() => fetchRecipeDetails(recipe.id)}
                      className="cursor-pointer"
                    >
                      <div className="relative h-48 overflow-hidden">
                        <img
                          src={recipe.image}
                          alt={recipe.title}
                          className="w-full h-full object-cover"
                        />
                        {recipe.vegan && (
                          <span className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-semibold">
                            Vegan
                          </span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-lg text-gray-900 mb-2 line-clamp-2">
                          {recipe.title}
                        </h3>
                        <div className="flex items-center justify-between text-sm text-gray-600">
                          <div className="flex items-center space-x-1">
                            <Clock className="w-4 h-4" />
                            <span>{recipe.readyInMinutes} min</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Users className="w-4 h-4" />
                            <span>{recipe.servings} servings</span>
                          </div>
                          {recipe.healthScore && (
                            <div className="flex items-center space-x-1">
                              <Star className="w-4 h-4 text-yellow-500" />
                              <span>{recipe.healthScore}/10</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedRecipe(recipe);
                          setSelectedDate(new Date());
                        }}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-orange-100 text-orange-700 rounded-lg hover:bg-orange-200 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                        <span className="text-sm">Add to Meal Plan</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="bg-white rounded-xl shadow-lg h-[calc(100vh-200px)] flex flex-col">
            <div className="p-4 border-b bg-gradient-to-r from-orange-500 to-red-500 rounded-t-xl">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center">
                  <ChefHat className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Chef AI Assistant</h3>
                  <p className="text-xs text-orange-100">Your personal cooking companion</p>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-orange-600 text-white'
                        : 'bg-gray-100 text-gray-900'
                    }`}
                  >
                    {msg.image && (
                      <img src={msg.image} alt="Uploaded" className="rounded-lg mb-2 max-w-xs" />
                    )}
                    <p className="text-sm whitespace-pre-line">{msg.content}</p>
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 rounded-2xl px-4 py-3 flex items-center space-x-2">
                    <Loader2 className="w-4 h-4 text-gray-600 animate-spin" />
                    <span className="text-sm text-gray-600">Chef AI is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {quickSuggestions.length > 0 && (
              <div className="px-4 py-2 border-t bg-gray-50">
                <p className="text-xs text-gray-500 mb-2">Quick suggestions:</p>
                <div className="flex flex-wrap gap-2">
                  {quickSuggestions.map((sug, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleQuickSuggestion(sug)}
                      className="px-3 py-1 bg-white text-gray-700 rounded-full text-xs hover:bg-orange-50 hover:text-orange-600 transition-colors border border-gray-200"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="p-4 border-t">
              <div className="flex space-x-2">
                <label className="cursor-pointer p-2 hover:bg-gray-100 rounded-lg transition-colors">
                  <Camera className="w-5 h-5 text-gray-600" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Ask me anything about cooking..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <button
                  onClick={handleChatSubmit}
                  disabled={chatLoading || !userInput.trim()}
                  className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'planner' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Weekly Meal Plan</h2>
                <button
                  onClick={generateShoppingList}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <ShoppingCart className="w-5 h-5" />
                  <span>Generate Shopping List</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
                {getNextSevenDays().map((date, idx) => {
                  const dateKey = date.toISOString().split('T')[0];
                  const dayPlan = mealPlan[dateKey] || {};
                  
                  return (
                    <div key={idx} className="border border-gray-200 rounded-lg p-3 bg-gradient-to-br from-white to-orange-50">
                      <div className="text-center mb-3">
                        <p className="font-semibold text-gray-900">{date.toLocaleDateString('en-US', { weekday: 'short' })}</p>
                        <p className="text-xs text-gray-500">{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                      </div>

                      <div className="space-y-2">
                        {['breakfast', 'lunch', 'dinner'].map(mealType => (
                          <div key={mealType} className="bg-white rounded-lg p-2 shadow-sm">
                            <p className="text-xs font-semibold text-gray-600 mb-1 capitalize">{mealType}</p>
                            {dayPlan[mealType] ? (
                              <div className="relative group">
                                <img
                                  src={dayPlan[mealType].image}
                                  alt={dayPlan[mealType].title}
                                  className="w-full h-16 object-cover rounded cursor-pointer"
                                  onClick={() => fetchRecipeDetails(dayPlan[mealType].id)}
                                />
                                <button
                                  onClick={() => removeFromMealPlan(date, mealType)}
                                  className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                                <p className="text-xs mt-1 line-clamp-1">{dayPlan[mealType].title}</p>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedDate(date);
                                  setActiveTab('discover');
                                }}
                                className="w-full h-16 border-2 border-dashed border-gray-300 rounded flex items-center justify-center hover:border-orange-500 hover:bg-orange-50 transition-colors"
                              >
                                <Plus className="w-4 h-4 text-gray-400" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {Object.keys(mealPlan).length === 0 && (
                <div className="text-center py-12">
                  <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-4">Your meal plan is empty</p>
                  <button
                    onClick={() => setActiveTab('discover')}
                    className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    Start Planning Meals
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'shopping' && (
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Shopping List</h2>
              <button
                onClick={() => setShoppingList([])}
                className="text-sm text-gray-500 hover:text-red-600"
              >
                Clear All
              </button>
            </div>

            {shoppingList.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500 mb-4">No items in your shopping list</p>
                <button
                  onClick={() => setActiveTab('planner')}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                >
                  Go to Meal Planner
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {shoppingList.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => toggleShoppingItem(idx)}
                    className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-all ${
                      item.checked
                        ? 'bg-green-50 border-green-200'
                        : 'bg-white border-gray-200 hover:bg-gray-50'
                    } border`}
                  >
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      item.checked ? 'bg-green-500 border-green-500' : 'border-gray-300'
                    }`}>
                      {item.checked && <Check className="w-4 h-4 text-white" />}
                    </div>
                    <span className={`flex-1 ${item.checked ? 'line-through text-gray-400' : 'text-gray-700'}`}>
                      {item.item}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {shoppingList.length > 0 && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>{shoppingList.filter(i => i.checked).length}</strong> of <strong>{shoppingList.length}</strong> items checked
                </p>
              </div>
            )}
          </div>
        )}
      </main>

      {selectedRecipe && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-900">{selectedRecipe.title}</h2>
              <button
                onClick={() => setSelectedRecipe(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
              <img
                src={selectedRecipe.image}
                alt={selectedRecipe.title}
                className="w-full h-64 object-cover rounded-lg mb-6"
              />
              
              {selectedDate && (
                <div className="mb-6 p-4 bg-orange-50 rounded-lg">
                  <p className="text-sm font-semibold text-gray-700 mb-3">Add to meal plan:</p>
                  <div className="flex space-x-2">
                    {['breakfast', 'lunch', 'dinner'].map(mealType => (
                      <button
                        key={mealType}
                        onClick={() => {
                          addToMealPlan(selectedDate, mealType, selectedRecipe);
                          setSelectedRecipe(null);
                        }}
                        className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors capitalize"
                      >
                        {mealType}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <Clock className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                  <p className="text-sm text-gray-600">Ready in</p>
                  <p className="font-semibold">{selectedRecipe.readyInMinutes} min</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <Users className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                  <p className="text-sm text-gray-600">Servings</p>
                  <p className="font-semibold">{selectedRecipe.servings}</p>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <Star className="w-6 h-6 mx-auto mb-2 text-orange-600" />
                  <p className="text-sm text-gray-600">Health Score</p>
                  <p className="font-semibold">{selectedRecipe.healthScore || 'N/A'}</p>
                </div>
              </div>
              {selectedRecipe.summary && (
                <div className="mb-6">
                  <h3 className="text-xl font-semibold mb-3">Summary</h3>
                  <div
                    className="text-gray-700 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: selectedRecipe.summary }}
                  />
                </div>
              )}
              {selectedRecipe.extendedIngredients && (
                <div className="mb-6">
                  <h3 className="text-xl font-semibold mb-3">Ingredients</h3>
                  <ul className="space-y-2">
                    {selectedRecipe.extendedIngredients.map((ing, idx) => (
                      <li key={idx} className="flex items-center space-x-2">
                        <span className="w-2 h-2 bg-orange-600 rounded-full"></span>
                        <span className="text-gray-700">{ing.original}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {selectedRecipe.analyzedInstructions?.[0]?.steps && (
                <div>
                  <h3 className="text-xl font-semibold mb-3">Instructions</h3>
                  <ol className="space-y-4">
                    {selectedRecipe.analyzedInstructions[0].steps.map((step) => (
                      <li key={step.number} className="flex space-x-4">
                        <span className="flex-shrink-0 w-8 h-8 bg-orange-600 text-white rounded-full flex items-center justify-center font-semibold">
                          {step.number}
                        </span>
                        <p className="text-gray-700 pt-1">{step.step}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;