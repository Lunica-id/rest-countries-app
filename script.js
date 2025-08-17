document.addEventListener("DOMContentLoaded", () => {
const input = document.getElementById("countryInput");
const button = document.getElementById("searchButton");
const resultArea = document.getElementById("result");
const suggestions = document.getElementById("suggestions");

let allCountries = [];
let nameMap = {};

let map;

function initMap() {
    map = L.map('map').setView([20, 0], 2); 

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
}

async function loadAllCountries() {
    try {
        const res = await fetch("https://restcountries.com/v3.1/all?fields=name,translations");
        if (!res.ok) throw new Error("Failed");

        const data = await res.json();
        allCountries = [];
        nameMap = {};
        
        for (const country of data) {
            const englishName = country.name.common;
            const japaneseName = country.translations.jpn?.common;
            const nativeNames = Object.values(country.translations).map(t => t.common);

            if (japaneseName) {
                nameMap[japaneseName] = englishName;
            }

            nativeNames.forEach(name => {
                nameMap[name] = englishName;
            })
        }
        console.log("Complete to retrieve all data:", nameMap);
    } catch(err) {
        console.error("Error to retrieve all data:",err);
    }
}

loadAllCountries();

input.addEventListener("input", () => {
    const rawInput = input.value.trim();
    if (rawInput === "") {
        suggestions.style.display = "none";
        return;
    }

    const matches = Object.keys(nameMap).filter(name => 
        name.toLowerCase().includes(rawInput.toLowerCase())
    );

    if(matches.length > 0) {
        suggestions.innerHTML = matches.map(match => `<li class="countrySuggestions">${match}</li>`).join('');
        suggestions.style.display = "block";
    } else {
        suggestions.style.display = "none";
    }
})

suggestions.addEventListener("click", (e) => {
    const countryName = nameMap[e.target.textContent] || e.target.textContent;
    input.value = countryName;
    suggestions.style.display = "none";
    searchCountry(countryName);
})

button.addEventListener("click", () => {
    const rawInput = input.value.trim();
    const countryName = nameMap[rawInput] || rawInput;

    if (countryName === "") {
        resultArea.textContent = "Enter a country name.";
        return;
    }

    searchCountry(countryName);
})

async function highlightCountryBorder(countryName) {
  // 世界GeoJSONを取得
    const resp = await fetch("https://raw.githubusercontent.com/datasets/geo-countries/master/data/countries.geojson");
    const geojsonData = await resp.json();
    console.log(geojsonData);

  // 国境データから現在表示中の国をフィルター
    const feature = geojsonData.features.find(
    feature => feature.properties.name?.toLowerCase() === countryName.toLowerCase()
    );


    if (feature) {
        L.geoJSON(feature, {
            style: {
            color: '#831802ff',
            weight: 2,
            opacity: 0.7,
            fillOpacity: 0
            }
        }).addTo(map);
    } else {
        console.log("not found");
    }
}

async function searchCountry(countryName) {
    resultArea.textContent = "Searching...";

    try {
        const res = await fetch(`https://restcountries.com/v3.1/name/${encodeURIComponent(countryName)}`);
        if (!res.ok) throw new Error("Failed");

        const data = await res.json();
        const country = data[0];

        if (data.length === 0) {
            resultArea.classList.add("no-border");  
            resultArea.textContent = "No results found.";
        } else {
            resultArea.classList.remove("no-border");  
            const country = data[0];
            resultArea.innerHTML = `
                <h2>${country.name.common} (${country.translations.jpn?.common || "not found Japanese name"})</h2>
                <p class="info">Capital: <strong>${country.capital?.[0] || "unknown"}</strong></p>
                <p class="info">Region: <strong>${country.region}</strong></p>
                <p class="info">Population: <strong>${country.population.toLocaleString()}</strong></p>
                <p class="info">Flag:<br><img src="${country.flags.svg}" width="300" id="flag"></p>
            `;

            if (!document.getElementById("map")) {
                const mapDiv = document.createElement("div");
                mapDiv.id = "map";
                mapDiv.style.height = "400px"; 
                resultArea.appendChild(mapDiv); 
                initMap();
            }

            if (country.latlng) {
                const [lat, lng] = country.latlng;
                map.setView([lat, lng], 4);  
                await highlightCountryBorder(country.name.common);
            }

        }
    } catch (err) {
        resultArea.classList.add("no-border");
        resultArea.textContent = "Unable to retrieve country information";
        console.error(err);
    }
}
})