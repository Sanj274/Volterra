import { NextResponse } from 'next/server';
import { load } from 'cheerio';

// Cache duration: 24 hours (86400 seconds)
// Fuel prices in India typically update once daily
export const revalidate = 86400;

interface FuelPriceData {
  petrol: number;
  diesel: number;
  electricity: number;
  cng?: number;
  lastUpdated: string;
  location: string;
  source: string;
  note?: string;
  cities?: {
    name: string;
    petrol: number;
    diesel: number;
  }[];
}

// This endpoint fetches real-time fuel prices for India
export async function GET() {
  try {
    console.log('Fetching real-time fuel prices for India...');
    
    // Try multiple sources for reliability
    let prices = await fetchFromParkPlus();
    
    if (!prices) {
      prices = await fetchFromGoodReturns();
    }
    
    if (!prices) {
      prices = await fetchFromPetrolDieselPrice();
    }
    
    if (!prices) {
      prices = await fetchFromFuelPriceAPI();
    }
    
    if (!prices) {
      console.log('All sources failed, using fallback prices');
      prices = getFallbackPrices();
    }
    
    return NextResponse.json(prices, {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200'
      }
    });
  } catch (error) {
    console.error('Error fetching fuel prices:', error);
    return NextResponse.json(getFallbackPrices());
  }
}

// Method 1: Fetch from ParkPlus (most reliable Indian fuel price website)
async function fetchFromParkPlus(): Promise<FuelPriceData | null> {
  try {
    console.log('Trying ParkPlus...');
    
    // Major Indian cities to fetch prices from
    const cities = [
      { name: 'Chennai', url: 'petrol-diesel-price-in-chennai' },
      { name: 'Delhi', url: 'petrol-diesel-price-in-delhi' },
      { name: 'Mumbai', url: 'petrol-diesel-price-in-mumbai' },
      { name: 'Bangalore', url: 'petrol-diesel-price-in-bangalore' },
      { name: 'Hyderabad', url: 'petrol-diesel-price-in-hyderabad' },
      { name: 'Pune', url: 'petrol-diesel-price-in-pune' }
    ];
    
    const cityPrices: { name: string; petrol: number; diesel: number }[] = [];
    let totalPetrol = 0;
    let totalDiesel = 0;
    let successCount = 0;
    
    // Fetch prices from multiple cities
    for (const city of cities) {
      try {
        const response = await fetch(`https://parkplus.io/fuel-price/${city.url}`, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          },
          next: { revalidate: 86400 }
        });
        
        if (!response.ok) continue;
        
        const html = await response.text();
        const $ = load(html);
        
        // Parse the table - looking for "Today" row
        let petrolPrice = 0;
        let dieselPrice = 0;
        
        // Method 1: Try to find prices in table
        $('table tr').each((i: number, row: any) => {
          const cols = $(row).find('td');
          if (cols.length >= 3) {
            const dayText = $(cols[0]).text().trim().toLowerCase();
            
            // Look for "Today" row
            if (dayText.includes('today')) {
              const petrolText = $(cols[1]).text().trim();
              const dieselText = $(cols[2]).text().trim();
              
              petrolPrice = parseFloat(petrolText.replace(/[₹,\s]/g, ''));
              dieselPrice = parseFloat(dieselText.replace(/[₹,\s]/g, ''));
            }
          }
        });
        
        // Method 2: Try to find prices in specific elements or text
        if (!petrolPrice || !dieselPrice) {
          // Look for text patterns like "Today's Petrol Price in Chennai is INR 100.9 per liter"
          const bodyText = $('body').text();
          
          const petrolMatch = bodyText.match(/Today'?s?\s+Petrol\s+Price.*?INR\s+([\d.]+)/i);
          const dieselMatch = bodyText.match(/Today'?s?\s+diesel\s+price.*?INR\s+([\d.]+)/i);
          
          if (petrolMatch) petrolPrice = parseFloat(petrolMatch[1]);
          if (dieselMatch) dieselPrice = parseFloat(dieselMatch[1]);
        }
        
        // Validate and add prices
        if (!isNaN(petrolPrice) && !isNaN(dieselPrice) && petrolPrice > 50 && dieselPrice > 50) {
          cityPrices.push({ name: city.name, petrol: petrolPrice, diesel: dieselPrice });
          totalPetrol += petrolPrice;
          totalDiesel += dieselPrice;
          successCount++;
          console.log(`✓ ${city.name}: Petrol ₹${petrolPrice}, Diesel ₹${dieselPrice}`);
        }
      } catch (cityError) {
        console.error(`Failed to fetch ${city.name}:`, cityError);
        continue;
      }
    }
    
    if (successCount > 0) {
      const avgPetrol = parseFloat((totalPetrol / successCount).toFixed(2));
      const avgDiesel = parseFloat((totalDiesel / successCount).toFixed(2));
      
      console.log(`✓ ParkPlus Success: Avg Petrol ₹${avgPetrol}, Avg Diesel ₹${avgDiesel} from ${successCount} cities`);
      
      return {
        petrol: avgPetrol,
        diesel: avgDiesel,
        electricity: 7.5, // Average residential rate in India
        cng: 75.61,
        lastUpdated: new Date().toISOString(),
        location: `India (Average of ${successCount} major cities)`,
        source: 'ParkPlus',
        note: `Updated daily. Prices averaged from ${successCount} cities: ${cityPrices.map(c => c.name).join(', ')}.`,
        cities: cityPrices
      };
    }
    
    throw new Error('No valid prices fetched from any city');
  } catch (error) {
    console.error('ParkPlus failed:', error);
    return null;
  }
}

// Method 2: Fetch from GoodReturns (reliable Indian fuel price website)
async function fetchFromGoodReturns(): Promise<FuelPriceData | null> {
  try {
    console.log('Trying GoodReturns...');
    const response = await fetch('https://www.goodreturns.in/petrol-price.html', {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      },
      next: { revalidate: 86400 }
    });

    if (!response.ok) throw new Error('GoodReturns fetch failed');

    const html = await response.text();
    const $ = load(html);
    
    // Extract prices for major cities
    const cities: { name: string; petrol: number; diesel: number }[] = [];
    let avgPetrol = 0;
    let avgDiesel = 0;
    
    // This will parse the table structure from GoodReturns
    $('table tr').each((i: number, row: any) => {
      if (i === 0) return; // Skip header
      const cols = $(row).find('td');
      if (cols.length >= 3) {
        const cityName = $(cols[0]).text().trim();
        const petrolText = $(cols[1]).text().trim();
        const dieselText = $(cols[2]).text().trim();
        
        const petrolPrice = parseFloat(petrolText.replace(/[₹,]/g, ''));
        const dieselPrice = parseFloat(dieselText.replace(/[₹,]/g, ''));
        
        if (!isNaN(petrolPrice) && !isNaN(dieselPrice) && petrolPrice > 0 && dieselPrice > 0) {
          cities.push({ name: cityName, petrol: petrolPrice, diesel: dieselPrice });
          avgPetrol += petrolPrice;
          avgDiesel += dieselPrice;
        }
      }
    });
    
    if (cities.length > 0) {
      avgPetrol = parseFloat((avgPetrol / cities.length).toFixed(2));
      avgDiesel = parseFloat((avgDiesel / cities.length).toFixed(2));
      
      console.log('Successfully fetched from GoodReturns:', { avgPetrol, avgDiesel });
      
      return {
        petrol: avgPetrol,
        diesel: avgDiesel,
        electricity: 7.5, // Average residential rate
        cng: 75.61,
        lastUpdated: new Date().toISOString(),
        location: 'India (Average of major cities)',
        source: 'GoodReturns',
        note: `Updated daily. Prices averaged from ${cities.length} cities.`,
        cities: cities.slice(0, 10) // Top 10 cities
      };
    }
    
    throw new Error('No valid data found');
  } catch (error) {
    console.error('GoodReturns failed:', error);
    return null;
  }
}

// Method 3: Fetch from PetrolDieselPrice.com API
async function fetchFromPetrolDieselPrice(): Promise<FuelPriceData | null> {
  try {
    console.log('Trying PetrolDieselPrice API...');
    
    // This API provides JSON data for Indian fuel prices
    const response = await fetch('https://www.petroldieselprice.com/price', {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        'Accept': 'application/json'
      },
      next: { revalidate: 86400 }
    });

    if (!response.ok) throw new Error('PetrolDieselPrice fetch failed');

    const data = await response.json();
    
    if (data && data.petrol && data.diesel) {
      console.log('Successfully fetched from PetrolDieselPrice');
      return {
        petrol: parseFloat(data.petrol),
        diesel: parseFloat(data.diesel),
        electricity: 7.5,
        cng: data.cng ? parseFloat(data.cng) : 75.61,
        lastUpdated: new Date().toISOString(),
        location: data.location || 'India',
        source: 'PetrolDieselPrice.com',
        note: 'Updated daily from official sources'
      };
    }
    
    throw new Error('Invalid data structure');
  } catch (error) {
    console.error('PetrolDieselPrice failed:', error);
    return null;
  }
}

// Method 4: Free Fuel Price API
async function fetchFromFuelPriceAPI(): Promise<FuelPriceData | null> {
  try {
    console.log('Trying free fuel price API...');
    
    // Try to fetch Delhi prices (capital, often used as reference)
    const cities = ['delhi', 'mumbai', 'bangalore', 'chennai'];
    const prices: number[] = [];
    const dieselPrices: number[] = [];
    
    for (const city of cities) {
      try {
        const response = await fetch(`https://api.fuel.com/v1/prices?city=${city}`, {
          next: { revalidate: 86400 }
        });
        
        if (response.ok) {
          const data = await response.json();
          if (data.petrol) prices.push(data.petrol);
          if (data.diesel) dieselPrices.push(data.diesel);
        }
      } catch (e) {
        // Skip failed city
        continue;
      }
    }
    
    if (prices.length > 0 && dieselPrices.length > 0) {
      const avgPetrol = prices.reduce((a, b) => a + b, 0) / prices.length;
      const avgDiesel = dieselPrices.reduce((a, b) => a + b, 0) / dieselPrices.length;
      
      console.log('Successfully fetched from fuel API');
      return {
        petrol: parseFloat(avgPetrol.toFixed(2)),
        diesel: parseFloat(avgDiesel.toFixed(2)),
        electricity: 7.5,
        lastUpdated: new Date().toISOString(),
        location: 'India (Major metros)',
        source: 'Fuel Price API',
        note: 'Updated daily'
      };
    }
    
    throw new Error('No valid data');
  } catch (error) {
    console.error('Fuel Price API failed:', error);
    return null;
  }
}

// Fallback prices (updated as of October 2024)
function getFallbackPrices(): FuelPriceData {
  return {
    petrol: 106.31, // Delhi average (Oct 2024)
    diesel: 94.27,  // Delhi average (Oct 2024)
    electricity: 7.5, // ₹ per kWh (average residential rate in India)
    cng: 75.61,
    lastUpdated: new Date().toISOString(),
    location: 'India (Delhi reference)',
    source: 'fallback',
    note: 'Using reference prices. Live data temporarily unavailable. Prices are approximate and vary by city and state.'
  };
}

