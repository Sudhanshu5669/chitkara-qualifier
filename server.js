const express = require('express');
const cors = require('cors');
require('dotenv').config();


const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const OFFICIAL_EMAIL = 'sudhanshu1514.be23@chitkarauniversity.edu.in';

function generateFibonacci(n) {
    if(n<0) return -1;
  if (!Number.isInteger(n) || n < 0) return [];

  if (n === 0) return [];
  if (n === 1) return [0];

  const arr = [0, 1];
  while (arr.length < n) {
    arr.push(arr[arr.length - 1] + arr[arr.length - 2]);
  }

  return arr;
}



function isPrime(num) {
    if (num < 2) return false;
    if (num === 2) return true;
    if (num % 2 === 0) return false;
    
    for (let i = 3; i <= Math.sqrt(num); i += 2) {
        if (num % i === 0) return false;
    }
    return true;
}


function filterPrimes(arr) {
    if (!Array.isArray(arr)) {
        throw new Error('Input must be an array');
    }
    
    return arr.filter(num => {
        if (!Number.isInteger(num)) {
            throw new Error('All elements must be integers');
        }
        return isPrime(num);
    });
}


function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
}


function calculateHCF(arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error('Input must be a non-empty array');
    }
    
    return arr.reduce((acc, num) => {
        if (!Number.isInteger(num) || num <= 0) {
            throw new Error('All elements must be positive integers');
        }
        return gcd(acc, num);
    });
}


function lcm(a, b) {
    return (a * b) / gcd(a, b);
}

function calculateLCM(arr) {
    if (!Array.isArray(arr) || arr.length === 0) {
        throw new Error('Input must be a non-empty array');
    }
    
    return arr.reduce((acc, num) => {
        if (!Number.isInteger(num) || num <= 0) {
            throw new Error('All elements must be positive integers');
        }
        return lcm(acc, num);
    });
}

async function getAIResponse(question) {
    if (!question || typeof question !== 'string') {
        throw new Error('Question must be a non-empty string');
    }
    
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
        throw new Error('GEMINI_API_KEY not configured');
    }
    
    try {
        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${apiKey}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{
                            text: `Answer this question in strictly a single word: ${question}`
                        }]
                    }]
                })
            }
        );
        
        if (!response.ok) {
            throw new Error(`Gemini API error: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Invalid response from Gemini API');
        }
        
        const answer = data.candidates[0].content.parts[0].text.trim();
        
        return answer.split(' ').slice(0, 3).join(' ');
        
    } catch (error) {
        console.error('AI API Error:', error);
        throw new Error('Failed to get AI response');
    }
}

app.post('/bfhl', async (req, res) => {
    try {
        const body = req.body;
        
        const validKeys = ['fibonacci', 'prime', 'lcm', 'hcf', 'AI'];
        const receivedKeys = Object.keys(body).filter(key => validKeys.includes(key));
        
        if (receivedKeys.length === 0) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: 'Request must contain one of: fibonacci, prime, lcm, hcf, AI'
            });
        }
        
        if (receivedKeys.length > 1) {
            return res.status(400).json({
                is_success: false,
                official_email: OFFICIAL_EMAIL,
                error: 'Request must contain exactly one operation key'
            });
        }
        
        const key = receivedKeys[0];
        const value = body[key];
        let result;
        
        switch (key) {
            case 'fibonacci':
                result = generateFibonacci(value);
                break;
                
            case 'prime':
                result = filterPrimes(value);
                break;
                
            case 'lcm':
                result = calculateLCM(value);
                break;
                
            case 'hcf':
                result = calculateHCF(value);
                break;
                
            case 'AI':
                result = await getAIResponse(value);
                break;
                
            default:
                return res.status(400).json({
                    is_success: false,
                    official_email: OFFICIAL_EMAIL,
                    error: 'Invalid operation key'
                });
        }
        
        if(result == -1) return res.status(400).json({
            is_success: false,
            official_email: OFFICIAL_EMAIL,
            data: "Please provide a valid number."
        });

        return res.status(200).json({
            is_success: true,
            official_email: OFFICIAL_EMAIL,
            data: result
        });
        
    } catch (error) {
        console.error('Error processing request:', error);
        
        return res.status(400).json({
            is_success: false,
            official_email: OFFICIAL_EMAIL,
            error: error.message || 'Invalid input'
        });
    }
});

app.get('/health', (req, res) => {
    res.status(200).json({
        is_success: true,
        official_email: OFFICIAL_EMAIL
    });
});

app.get('/', (req, res) => {
    res.json({
        message: 'Chitkara Qualifier 1 API',
        endpoints: {
            health: 'GET /health',
            bfhl: 'POST /bfhl'
        }
    });
});

app.use((req, res) => {
    res.status(404).json({
        is_success: false,
        error: 'Endpoint not found'
    });
});

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        is_success: false,
        error: 'Internal server error'
    });
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
});

module.exports = app;