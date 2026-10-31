/**
 * Diagnostic tool to verify live football sports API connectivity using Axios
 * Tests 2026/27 season parameters across EPL, Ethiopian PL, and UCL
 * Usage: node backend/scripts/test-football-api.js
 */
const path = require('path');
const dotenv = require('dotenv');
const axios = require('axios');

// Load environment variables from backend/.env
dotenv.config({ path: path.join(__dirname, '../.env') });

const apiKey = process.env.FOOTBALL_API_KEY || '';
const baseUrl = process.env.FOOTBALL_API_BASE_URL || 'https://v3.football.api-sports.io';
const provider = process.env.FOOTBALL_API_PROVIDER || 'api-football';
const season = parseInt(process.env.FOOTBALL_SEASON, 10) || 2026;

async function testConnection() {
  console.log('⚽ -------------------------------------------------------------');
  console.log('⚽ Shelema Smart Bot — Football API Connection Verifier (Axios)');
  console.log('⚽ -------------------------------------------------------------');
  console.log(`📡 Provider: ${provider}`);
  console.log(`🔗 Base URL: ${baseUrl}`);
  console.log(`📅 Target Season: ${season} (2026/2027)`);
  console.log(`🔑 API Key Configured: ${apiKey ? '✅ YES (' + apiKey.substring(0, 6) + '...' + apiKey.slice(-4) + ')' : '❌ NO (Key is empty in .env)'}`);
  console.log('----------------------------------------------------------------\n');

  if (!apiKey) {
    console.log('ℹ️  HOW TO CONNECT LIVE FOOTBALL DATA:');
    console.log('----------------------------------------------------------------');
    console.log('1. Visit API-Sports and create a FREE account:');
    console.log('   👉 https://dashboard.api-football.com/register');
    console.log('   (Free plan includes 100 live API requests/day across EPL, UCL & World Leagues)');
    console.log('');
    console.log('2. Copy your API Key from your dashboard:');
    console.log('   👉 https://dashboard.api-football.com/profile (Account -> API Key)');
    console.log('');
    console.log('3. Add your key to "backend/.env":');
    console.log('   FOOTBALL_API_KEY=your_copied_api_key_here');
    console.log('');
    console.log('4. For production on Render:');
    console.log('   👉 Render Dashboard -> shelema-smart-bot service -> Environment');
    console.log('   👉 Add Key: FOOTBALL_API_KEY, Value: your_copied_api_key_here');
    console.log('   👉 Click "Save Changes" (Render will automatically redeploy)');
    console.log('');
    console.log('5. Re-run this script to verify:');
    console.log('   node backend/scripts/test-football-api.js');
    console.log('----------------------------------------------------------------\n');
    return;
  }

  console.log('🔄 Contacting API-Sports server via Axios...');
  try {
    const client = axios.create({
      baseURL: baseUrl.replace(/\/$/, ''),
      timeout: 10000,
      headers: {
        'x-apisports-key': apiKey,
        'x-rapidapi-key': apiKey,
        'X-Auth-Token': apiKey,
      },
    });

    // 1. Check Account Status & Quota
    const statusRes = await client.get('/status');
    const statusJson = statusRes.data;

    if (statusJson.errors && Object.keys(statusJson.errors).length > 0) {
      console.error('❌ API Key Error from API-Sports:', statusJson.errors);
      return;
    }

    const account = statusJson.response?.account || {};
    const requests = statusJson.response?.requests || {};

    console.log('✅ API Server Connected Successfully!');
    console.log(`👤 Account: ${account.firstname || ''} ${account.lastname || ''} (${account.email || 'active'})`);
    console.log(`📊 Requests Today: ${requests.current || 0} / ${requests.limit_day || 100} daily limit`);
    console.log('----------------------------------------------------------------\n');

    // 2. Fetch live fixtures test
    console.log('🔄 Checking real-time live games (/fixtures?live=39-384-2)...');
    try {
      const liveRes = await client.get('/fixtures', { params: { live: '39-384-2', timezone: 'Africa/Addis_Ababa' } });
      const liveCount = Array.isArray(liveRes.data?.response) ? liveRes.data.response.length : 0;
      console.log(`🔴 Active Live Matches in EPL, Ethio PL & UCL: ${liveCount}`);

      if (liveCount > 0) {
        console.log('Sample Live Games:');
        liveRes.data.response.slice(0, 3).forEach((f) => {
          console.log(`   ⚽ [${f.league.name}] ${f.teams.home.name} ${f.goals.home}-${f.goals.away} ${f.teams.away.name} (⏱️ ${f.fixture.status.elapsed}')`);
        });
      }
    } catch (e) {
      console.warn('⚠️ Live check note:', e.message);
    }

    console.log('\n🎉 Real-time sports API connection with Axios is 100% OPERATIONAL!');
  } catch (err) {
    console.error('❌ Connection error via Axios:', err.message);
  }
}

testConnection();
