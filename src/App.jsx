import React, { useState, useEffect } from 'react';

const COUNTRY_PROFILES = {
  US: { name: 'United States', locale: 'en-US', timezone: 'America/New_York', coordinates: { latitude: 40.7128, longitude: -74.0060, accuracy: 10 } },
  UK: { name: 'United Kingdom', locale: 'en-GB', timezone: 'Europe/London', coordinates: { latitude: 51.5074, longitude: -0.1278, accuracy: 10 } },
  DE: { name: 'Germany', locale: 'de-DE', timezone: 'Europe/Berlin', coordinates: { latitude: 52.5200, longitude: 13.4050, accuracy: 10 } },
  JP: { name: 'Japan', locale: 'ja-JP', timezone: 'Asia/Tokyo', coordinates: { latitude: 35.6762, longitude: 139.6503, accuracy: 10 } }
};

export default function App() {
  const [ngrokUrl, setNgrokUrl] = useState('');
  const [profileId, setProfileId] = useState('');
  const [proxyString, setProxyString] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('US');
  const [locale, setLocale] = useState(COUNTRY_PROFILES.US.locale);
  const [timezone, setTimezone] = useState(COUNTRY_PROFILES.US.timezone);
  const [coords, setCoords] = useState(COUNTRY_PROFILES.US.coordinates);
  const [targetUrl, setTargetUrl] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: '', msg: '' });
  const [history, setHistory] = useState([]);

  const cleanUrl = (url) => url.replace(/\/$/, "");

  const pullSystemLogs = async () => {
    if (!ngrokUrl) return;
    try {
      const targetEndpoint = `${cleanUrl(ngrokUrl)}/api/v1/sessions/history`;
      const response = await fetch(targetEndpoint, {
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      const output = await response.json();
      if (output.success) setHistory(output.history);
    } catch (err) {
      console.error('Error fetching historical process data logs:', err);
    }
  };

  useEffect(() => {
    if (ngrokUrl) {
      pullSystemLogs();
      const interval = setInterval(pullSystemLogs, 8000);
      return () => clearInterval(interval);
    }
  }, [ngrokUrl]);

  const handleCountryChange = (e) => {
    const code = e.target.value;
    setSelectedCountry(code);
    setLocale(COUNTRY_PROFILES[code].locale);
    setTimezone(COUNTRY_PROFILES[code].timezone);
    setCoords(COUNTRY_PROFILES[code].coordinates);
  };

  const handleLaunch = async (e) => {
    e.preventDefault();
    setStatus({ type: '', msg: '' });

    const proxyRegex = /^[^:]+:[0-9]+:[^:]+:[^:]+$/;
    if (!proxyRegex.test(proxyString)) {
      setStatus({ type: 'error', msg: 'Proxy String must strictly follow IP:Port:Username:Password format.' });
      return;
    }

    if (!ngrokUrl) {
      setStatus({ type: 'error', msg: 'Valid Backend Base Endpoint Ngrok URL is required.' });
      return;
    }

    setLoading(true);

    try {
      const payload = { profileId, proxyString, locale, timezone, coordinates: coords, targetUrl };
      const response = await fetch(`${cleanUrl(ngrokUrl)}/api/v1/launch-session`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Server processing error.');

      setStatus({ type: 'success', msg: data.message });
      pullSystemLogs();
    } catch (err) {
      setStatus({ type: 'error', msg: err.message });
    } finally {
      setLoading(false);
    }
  };

  const executeEmergencyKill = async (id) => {
    try {
      const url = `${cleanUrl(ngrokUrl)}/api/v1/sessions/${id}`;
      await fetch(url, { 
        method: 'DELETE',
        headers: {
          'ngrok-skip-browser-warning': 'true'
        }
      });
      pullSystemLogs();
    } catch (err) {
      console.error('Failed to trigger session termination hook context:', err);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-6 antialiased selection:bg-teal-500 selection:text-black">
      <div className="w-full max-w-3xl bg-zinc-900 border border-zinc-800 rounded-lg p-6 shadow-2xl space-y-6">
        
        <header className="border-b border-zinc-800 pb-4">
          <h1 className="text-xl font-mono tracking-wider text-teal-400 font-bold">SHADOWSPHERE // PILOT CONTROLLER</h1>
          <p className="text-xs text-zinc-400 mt-1">Biometric Anti-Detection Sandbox & Live Scraping Hub</p>
        </header>

        <form onSubmit={handleLaunch} className="space-y-4 font-mono text-sm">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Backend Ngrok Endpoint URL</label>
            <input type="url" required value={ngrokUrl} onChange={(e) => setNgrokUrl(e.target.value)} placeholder="https://xxxx.ngrok-free.app" className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Profile Identifier</label>
              <input type="text" required value={profileId} onChange={(e) => setProfileId(e.target.value)} placeholder="e.g., node_session_01" className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors" />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Webshare Proxy Output String</label>
              <input type="text" required value={proxyString} onChange={(e) => setProxyString(e.target.value)} placeholder="IP:Port:Username:Password" className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors" />
            </div>
          </div>

          <div className="bg-zinc-950 border border-zinc-800 p-4 rounded space-y-3">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2 mb-2">
              <span className="text-xs font-semibold uppercase text-teal-500 tracking-wider">Geolocation Profiles</span>
              <select value={selectedCountry} onChange={handleCountryChange} className="bg-zinc-900 border border-zinc-700 text-xs rounded px-2 py-1 text-zinc-200 focus:outline-none focus:border-teal-500">
                {Object.keys(COUNTRY_PROFILES).map(code => (
                  <option key={code} value={code}>{COUNTRY_PROFILES[code].name}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-500 mb-1">Target Locale</label>
                <input type="text" value={locale} onChange={(e) => setLocale(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
              </div>
              <div>
                <label className="block text-zinc-500 mb-1">Target Timezone Override</label>
                <input type="text" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
              </div>
              <div className="md:col-span-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-zinc-500 mb-1">Latitude</label>
                  <input type="number" step="any" value={coords.latitude} onChange={(e) => setCoords({ ...coords, latitude: parseFloat(e.target.value) || 0 })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Longitude</label>
                  <input type="number" step="any" value={coords.longitude} onChange={(e) => setCoords({ ...coords, longitude: parseFloat(e.target.value) || 0 })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
                </div>
                <div>
                  <label className="block text-zinc-500 mb-1">Accuracy (m)</label>
                  <input type="number" value={coords.accuracy} onChange={(e) => setCoords({ ...coords, accuracy: parseInt(e.target.value) || 10 })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Target Destination URL</label>
            <input type="url" required value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)} placeholder="https://example.com" className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors" />
          </div>

          <div className='flex justify-center items-center'>
            <button type="submit" disabled={loading} className={`w-52 py-3 rounded uppercase font-bold tracking-widest text-xs transition-all ${loading ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' : 'bg-teal-500 hover:bg-teal-400 text-black active:scale-[0.99]'}`}>
            {loading ? 'Initializing Stealth Framework & Scraping Engines...' : 'Launch Stealth Session'}
          </button>

          </div>
        </form>

        {status.msg && (
          <div className={`p-3 rounded text-xs font-mono border ${status.type === 'error' ? 'bg-red-950/40 text-red-400 border-red-900' : 'bg-emerald-950/40 text-emerald-400 border-emerald-900'}`}>
            <span className="font-bold uppercase">[{status.type}]:</span> {status.msg}
          </div>
        )}

        <div className="border-t border-zinc-800 pt-4 font-mono">
          <h3 className="text-sm font-bold text-teal-400 mb-3 uppercase tracking-wider">Active Monitoring Database History</h3>
          <div className="overflow-x-auto border border-zinc-800 rounded">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="bg-zinc-950 text-zinc-400 uppercase font-semibold border-b border-zinc-800">
                <tr>
                  <th className="p-3">Profile</th>
                  <th className="p-3">Target Endpoint</th>
                  <th className="p-3">State</th>
                  <th className="p-3">Scraped Title Data</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800 bg-zinc-900/40">
                {history.map((item) => (
                  <tr key={item._id} className="hover:bg-zinc-800/40 transition-colors">
                    <td className="p-3 font-bold text-zinc-200">{item.profileId}</td>
                    <td className="p-3 truncate max-w-[120px] text-zinc-400">{item.targetUrl}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${item.status === 'completed' ? 'bg-emerald-950 text-emerald-400 border border-emerald-900' : item.status === 'running' ? 'bg-amber-950 text-amber-400 border border-amber-900' : 'bg-red-950 text-red-400 border border-red-900'}`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3 truncate max-w-[180px] text-zinc-400 font-sans">{item.extractedPayload?.title || 'None'}</td>
                    <td className="p-3">
                      {item.status === 'running' && (
                        <button onClick={() => executeEmergencyKill(item._id)} className="bg-red-950 hover:bg-red-900 text-red-400 border border-red-900 px-2 py-1 rounded font-bold uppercase text-[10px] tracking-tight transition-colors">Kill</button>
                      )}
                    </td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan="5" className="p-4 text-center text-zinc-600 italic">No persistent log records discovered.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
























// import React, { useState } from 'react';

// const COUNTRY_PROFILES = {
//   US: {
//     name: 'United States',
//     locale: 'en-US',
//     timezone: 'America/New_York',
//     coordinates: { latitude: 40.7128, longitude: -74.0060, accuracy: 10 }
//   },
//   UK: {
//     name: 'United Kingdom',
//     locale: 'en-GB',
//     timezone: 'Europe/London',
//     coordinates: { latitude: 51.5074, longitude: -0.1278, accuracy: 10 }
//   },
//   DE: {
//     name: 'Germany',
//     locale: 'de-DE',
//     timezone: 'Europe/Berlin',
//     coordinates: { latitude: 52.5200, longitude: 13.4050, accuracy: 10 }
//   },
//   JP: {
//     name: 'Japan',
//     locale: 'ja-JP',
//     timezone: 'Asia/Tokyo',
//     coordinates: { latitude: 35.6762, longitude: 139.6503, accuracy: 10 }
//   }
// };

// export default function App() {
//   const [ngrokUrl, setNgrokUrl] = useState('');
//   const [profileId, setProfileId] = useState('');
//   const [proxyString, setProxyString] = useState('');
//   const [selectedCountry, setSelectedCountry] = useState('US');
//   const [locale, setLocale] = useState(COUNTRY_PROFILES.US.locale);
//   const [timezone, setTimezone] = useState(COUNTRY_PROFILES.US.timezone);
//   const [coords, setCoords] = useState(COUNTRY_PROFILES.US.coordinates);
//   const [targetUrl, setTargetUrl] = useState('');

//   const [loading, setLoading] = useState(false);
//   const [status, setStatus] = useState({ type: '', msg: '' });

//   const handleCountryChange = (e) => {
//     const code = e.target.value;
//     setSelectedCountry(code);
//     setLocale(COUNTRY_PROFILES[code].locale);
//     setTimezone(COUNTRY_PROFILES[code].timezone);
//     setCoords(COUNTRY_PROFILES[code].coordinates);
//   };

//   const handleLaunch = async (e) => {
//     e.preventDefault();
//     setStatus({ type: '', msg: '' });

//     // Client-side regex for proxy matching format IP:Port:User:Pass
//     const proxyRegex = /^[^:]+:[0-9]+:[^:]+:[^:]+$/;
//     if (!proxyRegex.test(proxyString)) {
//       setStatus({ type: 'error', msg: 'Proxy String must strictly follow IP:Port:Username:Password format.' });
//       return;
//     }

//     if (!ngrokUrl) {
//       setStatus({ type: 'error', msg: 'Valid Backend Base Endpoint Ngrok URL is required.' });
//       return;
//     }

//     setLoading(true);

//     try {
//       const payload = {
//         profileId,
//         proxyString,
//         locale,
//         timezone,
//         coordinates: coords,
//         targetUrl
//       };

//       const cleanBaseUrl = ngrokUrl.replace(/\/$/, "");
//       const response = await fetch(`${cleanBaseUrl}/api/v1/launch-session`, {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify(payload)
//       });

//       const data = await response.json();

//       if (!response.ok) {
//         throw new Error(data.error || 'Server returned an unhandled system failure.');
//       }

//       setStatus({ type: 'success', msg: data.message });
//     } catch (err) {
//       setStatus({ type: 'error', msg: err.message });
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 antialiased selection:bg-teal-500 selection:text-black">
//       <div className="w-full max-w-2xl bg-zinc-900 border border-zinc-800 rounded-lg p-6 shadow-2xl">

//         <header className="mb-6 border-b border-zinc-800 pb-4">
//           <h1 className="text-xl font-mono tracking-wider text-teal-400 font-bold">SHADOWSPHERE // CONTROLLER</h1>
//           <p className="text-xs text-zinc-400 mt-1">Distributed Local Browser Optimization Node Dashboard</p>
//         </header>

//         <form onSubmit={handleLaunch} className="space-y-4 font-mono text-sm">

//           <div>
//             <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Backend Ngrok Endpoint URL</label>
//             <input
//               type="url" required value={ngrokUrl} onChange={(e) => setNgrokUrl(e.target.value)}
//               placeholder="https://xxxx-xxxx-xxxx.ngrok-free.app"
//               className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors"
//             />
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Profile Identifier</label>
//               <input
//                 type="text" required value={profileId} onChange={(e) => setProfileId(e.target.value)}
//                 placeholder="e.g., node_session_01"
//                 className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors"
//               />
//             </div>
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Webshare Proxy Output String</label>
//               <input
//                 type="text" required value={proxyString} onChange={(e) => setProxyString(e.target.value)}
//                 placeholder="IP:Port:Username:Password"
//                 className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors"
//               />
//             </div>
//           </div>

//           <div className="bg-zinc-950 border border-zinc-800 p-4 rounded space-y-3">
//             <div className="flex justify-between items-center border-b border-zinc-800 pb-2 mb-2">
//               <span className="text-xs font-semibold uppercase text-teal-500 tracking-wider">Geolocation Profiles</span>
//               <select
//                 value={selectedCountry} onChange={handleCountryChange}
//                 className="bg-zinc-900 border border-zinc-700 text-xs rounded px-2 py-1 text-zinc-200 focus:outline-none focus:border-teal-500"
//               >
//                 {Object.keys(COUNTRY_PROFILES).map(code => (
//                   <option key={code} value={code}>{COUNTRY_PROFILES[code].name}</option>
//                 ))}
//               </select>
//             </div>

//             <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
//               <div>
//                 <label className="block text-zinc-500 mb-1">Target Locale</label>
//                 <input type="text" value={locale} onChange={(e) => setLocale(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
//               </div>
//               <div>
//                 <label className="block text-zinc-500 mb-1">Target Timezone Override</label>
//                 <input type="text" value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
//               </div>
//               <div className="md:col-span-2 grid grid-cols-3 gap-2">
//                 <div>
//                   <label className="block text-zinc-500 mb-1">Latitude</label>
//                   <input type="number" step="any" value={coords.latitude} onChange={(e) => setCoords({ ...coords, latitude: parseFloat(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
//                 </div>
//                 <div>
//                   <label className="block text-zinc-500 mb-1">Longitude</label>
//                   <input type="number" step="any" value={coords.longitude} onChange={(e) => setCoords({ ...coords, longitude: parseFloat(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
//                 </div>
//                 <div>
//                   <label className="block text-zinc-500 mb-1">Accuracy (m)</label>
//                   <input type="number" value={coords.accuracy} onChange={(e) => setCoords({ ...coords, accuracy: parseInt(e.target.value) })} className="w-full bg-zinc-900 border border-zinc-800 rounded p-1 text-zinc-300" />
//                 </div>
//               </div>
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Target Destination URL</label>
//             <input
//               type="url" required value={targetUrl} onChange={(e) => setTargetUrl(e.target.value)}
//               placeholder="https://example.com"
//               className="w-full bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-zinc-200 focus:outline-none focus:border-teal-500 transition-colors"
//             />
//           </div>

//           <button
//             type="submit" disabled={loading}
//             className={`w-full py-3 rounded uppercase font-bold tracking-widest text-xs transition-all ${loading
//                 ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
//                 : 'bg-teal-500 hover:bg-teal-400 text-black active:scale-[0.99]'
//               }`}
//           >
//             {loading ? 'Calibrating Hardware Fingerprints & Initializing Biometric Layer...' : 'Launch Stealth Session'}
//           </button>
//         </form>

//         {status.msg && (
//           <div className={`mt-4 p-3 rounded text-xs font-mono border ${status.type === 'error'
//               ? 'bg-red-950/40 text-red-400 border-red-900'
//               : 'bg-emerald-950/40 text-emerald-400 border-emerald-900'
//             }`}>
//             <span className="font-bold uppercase">[{status.type}]:</span> {status.msg}
//           </div>
//         )}

//       </div>
//     </div>
//   );
// }