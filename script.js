const pokemonContainer = document.getElementById('pokemon-container');
const sortSelect = document.getElementById('sort-select');
const typeFilter = document.getElementById('type-filter');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const backToTopBtn = document.getElementById('back-to-top');
const loadingIndicator = document.getElementById('loading');

let allPokemon = [];
let currentPage = 1;
const pokemonPerPage = 20;

async function fetchPokemon() {
    try {
        showLoading();
        const response = await fetch('https://pokeapi.co/api/v2/pokemon?limit=151');
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return data.results;
    } catch (error) {
        console.error('Error fetching Pokémon:', error);
        displayError(`Unable to fetch Pokémon data: ${error.message}`);
        return [];
    } finally {
        hideLoading();
    }
}

async function fetchPokemonDetails(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        return {
            id: data.id,
            name: data.name.charAt(0).toUpperCase() + data.name.slice(1),
            image: data.sprites.other['official-artwork'].front_default,
            types: data.types.map(type => type.type.name),
            height: data.height / 10,
            weight: data.weight / 10,
            abilities: data.abilities.map(ability => ability.ability.name),
            stats: data.stats.map(stat => ({
                name: stat.stat.name,
                value: stat.base_stat
            })),
            weaknesses: getWeaknesses(data.types.map(type => type.type.name)),
            description: await fetchPokemonDescription(data.species.url)
        };
    } catch (error) {
        console.error('Error fetching Pokémon details:', error);
        displayError(`Unable to fetch details for ${url}: ${error.message}`);
        return null;
    }
}

async function fetchPokemonDescription(speciesUrl) {
    try {
        const response = await fetch(speciesUrl);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        const data = await response.json();
        const englishEntry = data.flavor_text_entries.find(entry => entry.language.name === "en");
        return englishEntry ? englishEntry.flavor_text.replace(/\f/g, ' ') : "No description available.";
    } catch (error) {
        console.error('Error fetching Pokémon description:', error);
        return "Unable to fetch description.";
    }
}

function getWeaknesses(types) {
    const typeWeaknesses = {
        normal: ['fighting'],
        fire: ['water', 'ground', 'rock'],
        water: ['electric', 'grass'],
        electric: ['ground'],
        grass: ['fire', 'ice', 'poison', 'flying', 'bug'],
        ice: ['fire', 'fighting', 'rock', 'steel'],
        fighting: ['flying', 'psychic', 'fairy'],
        poison: ['ground', 'psychic'],
        ground: ['water', 'grass', 'ice'],
        flying: ['electric', 'ice', 'rock'],
        psychic: ['bug', 'ghost', 'dark'],
        bug: ['flying', 'rock', 'fire'],
        rock: ['water', 'grass', 'fighting', 'ground', 'steel'],
        ghost: ['ghost', 'dark'],
        dragon: ['ice', 'dragon', 'fairy'],
        dark: ['fighting', 'bug', 'fairy'],
        steel: ['fire', 'fighting', 'ground'],
        fairy: ['poison', 'steel']
    };

    let weaknesses = new Set();
    types.forEach(type => {
        if (typeWeaknesses[type]) {
            typeWeaknesses[type].forEach(weakness => weaknesses.add(weakness));
        }
    });

    return Array.from(weaknesses);
}

function createPokemonCard(pokemon) {
    const card = document.createElement('div');
    card.classList.add('pokemon-card');
    card.setAttribute('data-type', pokemon.types[0]);
    card.innerHTML = `
        <img src="${pokemon.image}" alt="${pokemon.name}" class="pokemon-image">
        <div class="pokemon-info">
            <h2>#${pokemon.id.toString().padStart(3, '0')} ${pokemon.name}</h2>
            <p class="pokemon-types">${pokemon.types.map(type => `<span class="type ${type}">${type}</span>`).join('')}</p>
        </div>
    `;
    card.addEventListener('click', () => showPokemonDetails(pokemon));
    return card;
}

function showPokemonDetails(pokemon) {
    const modal = document.createElement('div');
    modal.classList.add('modal');
    modal.innerHTML = `
        <div class="modal-content">
            <span class="close">&times;</span>
            <div class="modal-header">
                <h2>${pokemon.name} #${pokemon.id.toString().padStart(3, '0')}</h2>
                <p class="pokemon-types">${pokemon.types.map(type => `<span class="type ${type}">${type}</span>`).join('')}</p>
            </div>
            <img src="${pokemon.image}" alt="${pokemon.name}" class="modal-image">
            <p class="pokemon-description">"${pokemon.description}"</p>
            <div class="pokemon-stats">
                <div class="stat">
                    <span>Height</span>
                    <span>${pokemon.height.toFixed(1)} m</span>
                </div>
                <div class="stat">
                    <span>Weight</span>
                    <span>${pokemon.weight.toFixed(1)} kg</span>
                </div>
            </div>
            <h3>Abilities</h3>
            <p>${pokemon.abilities.join(', ')}</p>
            <h3>Base Stats</h3>
            <canvas id="stats-chart"></canvas>
            <h3>Weaknesses</h3>
            <p class="pokemon-types">${pokemon.weaknesses.map(type => `<span class="type ${type}">${type}</span>`).join('')}</p>
        </div>
    `;
    document.body.appendChild(modal);

    // Make the modal visible
    modal.style.display = 'block';

    const ctx = modal.querySelector('#stats-chart').getContext('2d');
    new Chart(ctx, {
        type: 'radar',
        data: {
            labels: pokemon.stats.map(stat => stat.name),
            datasets: [{
                label: 'Base Stats',
                data: pokemon.stats.map(stat => stat.value),
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgb(255, 99, 132)',
                pointBackgroundColor: 'rgb(255, 99, 132)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgb(255, 99, 132)'
            }]
        },
        options: {
            elements: {
                line: {
                    borderWidth: 3
                }
            },
            scales: {
                r: {
                    angleLines: {
                        display: false
                    },
                    suggestedMin: 0,
                    suggestedMax: 100
                }
            }
        }
    });

    const closeButton = modal.querySelector('.close');
    closeButton.addEventListener('click', () => {
        document.body.removeChild(modal);
    });

    window.onclick = (event) => {
        if (event.target == modal) {
            document.body.removeChild(modal);
        }
    };
}

function renderPokemon(pokemonList, append = false) {
    if (!append) {
        pokemonContainer.innerHTML = '';
    }
    pokemonList.forEach(pokemon => {
        if (pokemon) {
            const card = createPokemonCard(pokemon);
            pokemonContainer.appendChild(card);
        }
    });
}

function sortPokemon(pokemonList, sortBy) {
    return [...pokemonList].sort((a, b) => {
        switch (sortBy) {
            case 'number-asc': return a.id - b.id;
            case 'number-desc': return b.id - a.id;
            case 'name-asc': return a.name.localeCompare(b.name);
            case 'name-desc': return b.name.localeCompare(a.name);
            default: return 0;
        }
    });
}

function filterPokemon(pokemonList, filterValue, filterType) {
    return pokemonList.filter(pokemon => {
        const nameMatch = pokemon.name.toLowerCase().includes(filterValue.toLowerCase());
        const idMatch = pokemon.id.toString().includes(filterValue);
        const typeMatch = filterType === 'all' || pokemon.types.includes(filterType);
        return (nameMatch || idMatch) && typeMatch;
    });
}

function showLoading() {
    loadingIndicator.style.display = 'flex';
}

function hideLoading() {
    loadingIndicator.style.display = 'none';
}

function displayError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.classList.add('error');
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
    setTimeout(() => {
        document.body.removeChild(errorDiv);
    }, 5000);
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function loadMorePokemon() {
    const start = (currentPage - 1) * pokemonPerPage;
    const end = start + pokemonPerPage;
    const pokemonToRender = allPokemon.slice(start, end);
    renderPokemon(pokemonToRender, true);
    currentPage++;
}

function handleSearch() {
    const searchTerm = searchInput.value;
    const filteredPokemon = filterPokemon(allPokemon, searchTerm, typeFilter.value);
    currentPage = 1;
    renderPokemon(filteredPokemon.slice(0, pokemonPerPage));
}

function populateTypeFilter() {
    const types = [...new Set(allPokemon.flatMap(pokemon => pokemon.types))];
    types.sort();
    typeFilter.innerHTML = '<option value="all">All Types</option>';
    types.forEach(type => {
        const option = document.createElement('option');
        option.value = type;
        option.textContent = type.charAt(0).toUpperCase() + type.slice(1);
        typeFilter.appendChild(option);
    });
}

async function init() {
    showLoading();
    const pokemonList = await fetchPokemon();
    if (pokemonList.length > 0) {
        allPokemon = await Promise.all(pokemonList.map(pokemon => fetchPokemonDetails(pokemon.url)));
        allPokemon = allPokemon.filter(pokemon => pokemon !== null);
        populateTypeFilter();
        loadMorePokemon();
    }
    hideLoading();
}

sortSelect.addEventListener('change', () => {
    const sortedPokemon = sortPokemon(allPokemon, sortSelect.value);
    currentPage = 1;
    renderPokemon(sortedPokemon.slice(0, pokemonPerPage));
});

typeFilter.addEventListener('change', handleSearch);
searchInput.addEventListener('input', debounce(handleSearch, 300));
searchBtn.addEventListener('click', handleSearch);

window.addEventListener('scroll', () => {
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 100) {
        loadMorePokemon();
    }

    if (window.scrollY > 500) {
        backToTopBtn.style.display = 'block';
    } else {
        backToTopBtn.style.display = 'none';
    }
});

backToTopBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
});

init();