import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTableStore } from '../store/tableStore';
import { ElopiaLogo } from '../components/ElopiaLogo';

interface Table {
  id: string;
  number: string;
  status: 'available' | 'occupied' | 'call-pending' | 'call-accepted';
  callTime?: string;
  acceptedTime?: string;
}

const TableLinkPage: React.FC = () => {
  const { tableData } = useParams<{ tableData: string }>();
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [showCallConfirmation, setShowCallConfirmation] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [debugInfo, setDebugInfo] = useState<string>('');
  const [processedCallId, setProcessedCallId] = useState<string | null>(null);

  // Auto-reset to "available" 5 seconds after waiter accepts
  useEffect(() => {
    if (selectedTable?.status === 'call-accepted') {
      
      const timer = setTimeout(async () => {
        
        try {
          console.log('[AUTO-RESET] 🔄 Starting auto-reset after 5 seconds');
          
          // Determine API URLs
          const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
          const callsApiUrl = isLocalhost
            ? 'http://localhost:3001/api/waiter-calls'
            : 'https://elopiacoffe.onrender.com/api/waiter-calls';
          const tableApiUrl = isLocalhost
            ? `http://localhost:3001/api/tables/${selectedTable.id}`
            : `https://elopiacoffe.onrender.com/api/tables/${selectedTable.id}`;
          
          // Delete all calls for this table
          const response = await fetch(callsApiUrl);
          if (response.ok) {
            const data = await response.json();
            const allCalls = data.data || [];
            const callsForThisTable = allCalls.filter((c: any) => c.tableId === selectedTable.id);
            
            for (const call of callsForThisTable) {
              // Use _id from MongoDB, not id
              const callId = call._id || call.id;
              const deleteUrl = isLocalhost
                ? `http://localhost:3001/api/waiter-calls/${callId}`
                : `https://elopiacoffe.onrender.com/api/waiter-calls/${callId}`;
              await fetch(deleteUrl, {
                method: 'DELETE',
              });
            }
          }
          
          // Update table status to available
          await fetch(tableApiUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              status: 'available',
              callTime: undefined,
              acceptedTime: undefined,
            }),
          });
          
          // Clear the processed call ID to allow new calls
          setProcessedCallId(null);
          
          // Update local state
          setSelectedTable({
            ...selectedTable,
            status: 'available',
            callTime: undefined,
            acceptedTime: undefined,
          });
          
          console.log('[AUTO-RESET] ✅ Reset complete');
        } catch (error) {
          console.error('[AUTO-RESET] ❌ Error:', error);
        }
      }, 5000); // 5 seconds (reduced from 7)
      
      return () => clearTimeout(timer);
    }
  }, [selectedTable?.status, selectedTable?.id]);

  useEffect(() => {
    try {
      setDebugInfo(`Raw param: ${tableData?.substring(0, 50)}...`);
      
      if (tableData) {
        // Try decoding as base64 first
        try {
          const decodedData = atob(tableData);
          const table = JSON.parse(decodedData);
          console.log('[TableLinkPage] Decoded table:', table);
          
          // Ensure status field exists - default to 'available'
          setSelectedTable({
            id: table.id,
            number: table.number,
            status: table.status || 'available',
            callTime: table.callTime,
            acceptedTime: table.acceptedTime,
          });
          setDebugInfo('Decoded from base64 ✓');
        } catch (decodeError) {
          console.error('[TableLinkPage] Decode error:', decodeError);
          // If base64 decode fails, treat it as plain table ID and create a dummy table
          const dummyTable: Table = {
            id: tableData,
            number: tableData.replace('table-', 'Table '),
            status: 'available',
          };
          setSelectedTable(dummyTable);
          setDebugInfo('Created from table ID');
        }
      }
    } catch (error) {
      console.error('Error processing table:', error);
      setDebugInfo(`Error: ${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  }, [tableData]);

  // ULTRA AGGRESSIVE: Poll API every 1 second for table AND call status updates
  useEffect(() => {
    if (!selectedTable?.id) return;

    const interval = setInterval(async () => {
      try {
        // Determine API URLs - use localhost if testing locally, otherwise use production
        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const tableApiUrl = isLocalhost
          ? `http://localhost:3001/api/tables/${selectedTable.id}`
          : `https://elopiacoffe.onrender.com/api/tables/${selectedTable.id}`;
        const callsApiUrl = isLocalhost
          ? 'http://localhost:3001/api/waiter-calls'
          : 'https://elopiacoffe.onrender.com/api/waiter-calls';
        
        // Check table status
        const tableResponse = await fetch(tableApiUrl);
        if (tableResponse.ok) {
          const tableData = await tableResponse.json();
          const tableFromAPI = tableData.data || tableData;
          
          // Check if any calls for this table were accepted
          const callsResponse = await fetch(callsApiUrl);
          if (callsResponse.ok) {
            const callsData = await callsResponse.json();
            const allCalls = callsData.data || [];
            const myCall = allCalls.find((c: any) => c.tableId === selectedTable.id);
            
            // Use _id from MongoDB
            const myCallId = myCall ? (myCall._id || myCall.id) : null;
            
            // If call was accepted AND we haven't processed this exact call yet, update table status
            if (myCall && myCall.status === 'accepted' && selectedTable.status !== 'call-accepted' && processedCallId !== myCallId) {
              // Mark this call as processed to prevent infinite loop
              setProcessedCallId(myCallId);
              setSelectedTable((prev) => ({
                ...prev!,
                status: 'call-accepted',
                acceptedTime: myCall.acceptedAt || new Date().toLocaleTimeString(),
              }));
            }
            // If no call exists but table thinks there is one, reset to available
            // BUT only if status is 'call-pending' (not 'call-accepted')
            // The 7-second auto-reset timer handles 'call-accepted' → 'available'
            else if (!myCall && selectedTable.status === 'call-pending') {
              // Pending call disappeared (waiter rejected/call deleted), reset immediately
              setProcessedCallId(null); // Clear processed call ID
              setSelectedTable((prev) => ({
                ...prev!,
                status: 'available',
                callTime: undefined,
                acceptedTime: undefined,
              }));
            }
            // Normal update from API only if status is available or occupied
            else if ((selectedTable.status === 'available' || selectedTable.status === 'occupied') && 
                     JSON.stringify(tableFromAPI) !== JSON.stringify(selectedTable)) {
              setSelectedTable((prev) => ({
                ...prev!,
                id: tableFromAPI.id || prev!.id,
                number: tableFromAPI.number || prev!.number,
                status: tableFromAPI.status || prev!.status,
                callTime: tableFromAPI.callTime,
                acceptedTime: tableFromAPI.acceptedTime,
              }));
            }
          }
        }
      } catch (err) {
        console.error('[TableLinkPage] ❌ API poll error:', err);
      }
    }, 1000); // Poll every 1 second for instant updates

    return () => {
      clearInterval(interval);
    };
  }, [selectedTable?.id, selectedTable?.status, processedCallId]);

  const handleCallWaiter = async () => {
    if (!selectedTable) {
      console.error('[CALL] ❌ No selected table');
      alert('Error: No table selected. Please refresh the page.');
      return;
    }
    
    try {
      console.log('[CALL] 📞 Starting call for table:', selectedTable.id, selectedTable.number);
      console.log('[CALL] 📊 Table status:', selectedTable.status);
      
      // Find which waiter is assigned to this table from localStorage
      const waiterTableAssignments = (() => {
        try {
          const saved = localStorage.getItem('restaurant-waiter-assignments');
          const assignments = saved ? JSON.parse(saved) : {};
          console.log('[CALL] 📋 Loaded assignments from localStorage:', assignments);
          return assignments;
        } catch (error) {
          console.error('[CALL] ❌ Error loading assignments from localStorage:', error);
          return {};
        }
      })();

      // Find the waiter assigned to this table
      let assignedWaiterId: string | null = null;
      for (const [waiterId, tableIds] of Object.entries(waiterTableAssignments)) {
        if ((tableIds as string[]).includes(selectedTable.id)) {
          assignedWaiterId = waiterId;
          break;
        }
      }
      
      console.log('[CALL] 🔍 Assigned waiter ID:', assignedWaiterId || 'NONE (shows to all waiters)');

      const newCall = {
        id: `call-${Date.now()}`,
        tableId: selectedTable.id,
        tableNumber: selectedTable.number,
        status: 'pending',
        timestamp: new Date().toLocaleTimeString(),
        ...(assignedWaiterId && { assignedWaiterId }), // Include waiter assignment if available
      };
      
      console.log('[CALL] 📤 Sending call to API:', newCall);
      
      // Determine API URL - use localhost if testing locally, otherwise use production
      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      const apiUrl = isLocalhost 
        ? 'http://localhost:3001/api/waiter-calls'
        : 'https://elopiacoffe.onrender.com/api/waiter-calls'; // Production (no port)
      
      console.log('[CALL] 🌐 API URL:', apiUrl);
      console.log('[CALL] 🏠 Is localhost?', isLocalhost);

      // Add table to frontend store FIRST
      const store = useTableStore.getState();
      const existingTable = store.tables.find(t => t.id === selectedTable.id);
      if (!existingTable) {
        console.log('[CALL] 📝 Adding table to store');
        store.addTable({
          id: selectedTable.id,
          number: selectedTable.number,
          status: 'call-pending',
          callTime: newCall.timestamp,
        });
      }

      // Save call to API
      console.log('[CALL] ⏳ Sending POST request...');
      const callResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCall),
      });

      console.log('[CALL] 📡 Response status:', callResponse.status);
      
      if (callResponse.ok) {
        console.log('[CALL] ✅ Call saved successfully');
        const responseData = await callResponse.json();
        console.log('[CALL] 📦 Response data:', responseData);
        
        // Update table status locally and on API
        const updatedTable: Table = {
          ...selectedTable,
          status: 'call-pending' as const,
          callTime: newCall.timestamp,
        };
        setSelectedTable(updatedTable);

        // Update on API
        const tableApiUrl = isLocalhost
          ? `http://localhost:3001/api/tables/${selectedTable.id}`
          : `https://elopiacoffe.onrender.com/api/tables/${selectedTable.id}`;
        
        console.log('[CALL] 🔄 Updating table status at:', tableApiUrl);
        
        const tableResponse = await fetch(tableApiUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'call-pending',
            callTime: newCall.timestamp,
          }),
        });
        
        console.log('[CALL] 📡 Table update status:', tableResponse.status);

        setShowCallConfirmation(true);
        setTimeout(() => {
          setShowCallConfirmation(false);
        }, 2000);
      } else {
        const errorText = await callResponse.text();
        console.error('[CALL] ❌ Call API error:', callResponse.status, errorText);
        alert(`Failed to call waiter. Error: ${callResponse.status} - ${errorText}`);
      }
    } catch (error) {
      console.error('[CALL] ❌ Exception calling waiter:', error);
      alert(`Error calling waiter: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      available: '✓ Available',
      occupied: '⊙ Occupied',
      'call-pending': '📞 Call Pending',
      'call-accepted': '✓ Call Accepted',
    };
    return labels[status] || status;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading table...</p>
        </div>
      </div>
    );
  }

  if (!selectedTable) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900 mb-4">Invalid Link</p>
          <p className="text-gray-600">The table link is broken or expired. Please request a new link from the restaurant.</p>
          {debugInfo && <p className="text-xs text-gray-400 mt-4">{debugInfo}</p>}
          {tableData && <p className="text-xs text-gray-400">Param: {tableData.substring(0, 30)}...</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-gray-50 to-slate-50 flex items-center justify-center overflow-hidden relative">
      {/* Subtle Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 25px 25px, #f59e0b 2%, transparent 0%), radial-gradient(circle at 75px 75px, #f59e0b 2%, transparent 0%)`,
          backgroundSize: '100px 100px'
        }}></div>
      </div>

      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-400 via-orange-500 to-orange-400"></div>

      {/* Main Content Container - Centered, No Scroll */}
      <div className="relative z-10 w-full max-w-3xl px-6 flex flex-col items-center justify-center">
        
        {/* 🏆 ELOPIA COFFEE LOGO - EXPANDED HORIZONTALLY */}
        <div className="mt-8 mb-12 animate-fade-in">
          <div className="flex justify-center items-center">
            <div className="relative w-full max-w-2xl px-4">
              {/* Subtle glow effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-orange-300 via-orange-400 to-orange-300 rounded-3xl blur-3xl opacity-20 animate-pulse"></div>
              {/* Logo container - wider aspect ratio */}
              <div className="relative bg-gray-50 rounded-3xl p-8">
                <div className="w-full h-64 md:h-80">
                  <ElopiaLogo size="xl" className="!w-full !h-full" />
                </div>
              </div>
            </div>
          </div>
          {/* Brand name */}
          <div className="text-center mt-6">
            <h2 className="text-3xl md:text-4xl font-black bg-gradient-to-r from-orange-700 via-orange-600 to-orange-700 bg-clip-text text-transparent">
              ELOPIA Coffee
            </h2>
            <p className="text-sm md:text-base text-gray-600 font-medium mt-2">Premium Ethiopian Coffee Experience</p>
          </div>
        </div>

        {/* Welcome Text with Animation */}
        <div className="text-center mb-10 space-y-6">
          <h1 className="text-6xl md:text-7xl font-black bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 bg-clip-text text-transparent animate-slide-down" style={{
            animation: 'slideDown 0.8s ease-out, fadeIn 0.8s ease-out',
            textShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            Welcome
          </h1>
          <div className="inline-block animate-fade-in-delay" style={{
            animation: 'fadeIn 1s ease-out 0.3s backwards'
          }}>
            <p className="text-xl md:text-2xl font-semibold text-gray-600 mb-3">Your Table</p>
            <div className="text-5xl md:text-6xl font-black bg-gradient-to-r from-orange-500 via-orange-500 to-orange-600 bg-clip-text text-transparent">
              {selectedTable.number}
            </div>
          </div>
        </div>

        {/* Status Indicator - Minimal & Elegant */}
        <div className="mb-14 animate-fade-in-delay-2" style={{
          animation: 'fadeIn 1s ease-out 0.6s backwards'
        }}>
          <div className={`inline-flex items-center gap-3 px-10 py-5 rounded-full font-bold text-xl shadow-xl border-2 ${
            selectedTable.status === 'available' ? 'bg-orange-50 text-orange-700 border-orange-200' :
            selectedTable.status === 'call-pending' ? 'bg-orange-50 text-orange-700 border-orange-200' :
            selectedTable.status === 'call-accepted' ? 'bg-orange-50 text-orange-700 border-orange-200' :
            'bg-gray-50 text-gray-700 border-gray-200'
          }`}>
            <span className={`w-4 h-4 rounded-full ${
              selectedTable.status === 'call-pending' ? 'animate-pulse' : ''
            } ${
              selectedTable.status === 'available' ? 'bg-orange-500' :
              selectedTable.status === 'call-pending' ? 'bg-orange-500' :
              selectedTable.status === 'call-accepted' ? 'bg-orange-500' :
              'bg-gray-500'
            }`}></span>
            {getStatusLabel(selectedTable.status)}
          </div>
        </div>

        {/* Action Buttons - Professional & Prominent */}
        <div className="w-full max-w-md animate-scale-in space-y-4" style={{
          animation: 'scaleIn 0.6s ease-out 0.9s backwards'
        }}>
          {(selectedTable.status === 'available' || selectedTable.status === 'occupied') && (
            <>
              {/* Call Waiter Button */}
              <button
                onClick={handleCallWaiter}
                className="group relative w-full overflow-hidden rounded-3xl shadow-2xl hover:shadow-3xl transition-all duration-300 transform hover:scale-105 active:scale-95"
              >
                {/* Gradient Background */}
                <div className="absolute inset-0 bg-gradient-to-br from-orange-500 via-orange-500 to-orange-600"></div>
                
                {/* Shine Effect */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent transform -skew-x-12 animate-shine"></div>
                </div>

                {/* Button Content */}
                <div className="relative px-12 py-10 flex flex-col items-center gap-5">
                  <div className="text-8xl transform group-hover:scale-110 transition-transform duration-300 filter drop-shadow-2xl">
                    🔔
                  </div>
                  <div className="text-center">
                    <p className="text-4xl font-black text-white mb-2 drop-shadow-lg">
                      Call Waiter
                    </p>
                    <p className="text-base text-white/90 font-semibold">
                      Tap for assistance
                    </p>
                  </div>
                </div>
              </button>

              {/* Menu Show Button - Minimal & Professional */}
              <button
                onClick={() => window.open('/browse-menu', '_blank')}
                className="group relative w-full overflow-hidden rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-102 active:scale-98"
              >
                {/* Gradient Background - Teal */}
                <div className="absolute inset-0 bg-gradient-to-r from-orange-600 to-orange-600"></div>
                
                {/* Button Content - Compact */}
                <div className="relative px-8 py-5 flex items-center justify-center gap-4">
                  <div className="text-3xl transform group-hover:scale-110 transition-transform duration-300">
                    📖
                  </div>
                  <div className="text-center">
                    <p className="text-xl font-bold text-white">
                      View Menu
                    </p>
                  </div>
                </div>
              </button>
            </>
          )}

          {selectedTable.status === 'call-pending' && (
            <div className="relative w-full rounded-3xl shadow-2xl overflow-hidden border-4 border-orange-300">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-500 animate-pulse"></div>
              <div className="relative px-12 py-10 flex flex-col items-center gap-5">
                <div className="relative">
                  <div className="absolute inset-0 animate-ping">
                    <div className="w-24 h-24 rounded-full bg-orange-200/60"></div>
                  </div>
                  <div className="relative text-8xl filter drop-shadow-2xl">⏳</div>
                </div>
                <div className="text-center">
                  <p className="text-4xl font-black text-white mb-2 drop-shadow-lg">
                    Calling Waiter...
                  </p>
                  <p className="text-base text-white/90 font-semibold">
                    Please wait a moment
                  </p>
                </div>
              </div>
            </div>
          )}

          {selectedTable.status === 'call-accepted' && (
            <div className="relative w-full rounded-3xl shadow-2xl overflow-hidden border-4 border-orange-300">
              <div className="absolute inset-0 bg-gradient-to-br from-orange-400 to-orange-500"></div>
              <div className="relative px-12 py-10 flex flex-col items-center gap-5">
                <div className="text-8xl animate-bounce filter drop-shadow-2xl">✓</div>
                <div className="text-center">
                  <p className="text-4xl font-black text-white mb-2 drop-shadow-lg">
                    Waiter On The Way!
                  </p>
                  <p className="text-base text-white/90 font-semibold">
                    Someone will be right with you
                  </p>
                  <p className="text-sm text-white/80 font-medium mt-2">
                    Resetting in 5 seconds...
                  </p>
                </div>
                
                {/* Manual Reset Button */}
                <button
                  onClick={async () => {
                    try {
                      console.log('[MANUAL-RESET] 🔄 User triggered reset');
                      
                      // Determine API URLs
                      const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
                      const callsApiUrl = isLocalhost
                        ? 'http://localhost:3001/api/waiter-calls'
                        : 'https://elopiacoffe.onrender.com/api/waiter-calls';
                      const tableApiUrl = isLocalhost
                        ? `http://localhost:3001/api/tables/${selectedTable.id}`
                        : `https://elopiacoffe.onrender.com/api/tables/${selectedTable.id}`;
                      
                      // Delete all calls for this table
                      const response = await fetch(callsApiUrl);
                      if (response.ok) {
                        const data = await response.json();
                        const allCalls = data.data || [];
                        const callsForThisTable = allCalls.filter((c: any) => c.tableId === selectedTable.id);
                        
                        for (const call of callsForThisTable) {
                          const callId = call._id || call.id;
                          const deleteUrl = isLocalhost
                            ? `http://localhost:3001/api/waiter-calls/${callId}`
                            : `https://elopiacoffe.onrender.com/api/waiter-calls/${callId}`;
                          await fetch(deleteUrl, {
                            method: 'DELETE',
                          });
                        }
                      }
                      
                      // Update table status to available
                      await fetch(tableApiUrl, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          status: 'available',
                          callTime: undefined,
                          acceptedTime: undefined,
                        }),
                      });
                      
                      // Clear the processed call ID
                      setProcessedCallId(null);
                      
                      // Update local state immediately
                      setSelectedTable({
                        ...selectedTable,
                        status: 'available',
                        callTime: undefined,
                        acceptedTime: undefined,
                      });
                      
                      console.log('[MANUAL-RESET] ✅ Reset complete');
                    } catch (error) {
                      console.error('[MANUAL-RESET] ❌ Error:', error);
                    }
                  }}
                  className="mt-4 px-8 py-3 bg-white hover:bg-gray-100 text-orange-600 font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all text-lg border-2 border-orange-200"
                >
                  🔄 Reset Now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Subtle Footer Info */}
        <div className="mt-14 animate-fade-in-delay-3" style={{
          animation: 'fadeIn 1s ease-out 1.2s backwards'
        }}>
          <div className="flex items-center gap-3 px-6 py-3 bg-white rounded-full shadow-md border border-gray-200">
            <span className="w-3 h-3 rounded-full bg-orange-500 animate-pulse shadow-lg shadow-orange-500/50"></span>
            <p className="text-base text-gray-700 font-semibold">Service Available</p>
          </div>
        </div>
      </div>

      {/* Success Toast */}
      {showCallConfirmation && (
        <div className="fixed top-8 left-1/2 transform -translate-x-1/2 z-50 animate-slide-down-fade">
          <div className="bg-orange-500 text-white px-10 py-5 rounded-2xl shadow-2xl flex items-center gap-5 border-2 border-orange-600">
            <div className="text-4xl">✓</div>
            <div>
              <p className="font-black text-xl">Request Sent!</p>
              <p className="text-base text-orange-100 font-medium">Your waiter has been notified</p>
            </div>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes shine {
          from {
            transform: translateX(-100%) skewX(-12deg);
          }
          to {
            transform: translateX(200%) skewX(-12deg);
          }
        }

        .animate-shine {
          animation: shine 2s ease-in-out infinite;
        }

        @keyframes slide-down-fade {
          from {
            opacity: 0;
            transform: translate(-50%, -20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }

        .animate-slide-down-fade {
          animation: slide-down-fade 0.5s ease-out;
        }
      `}</style>
    </div>
  );
};

export default TableLinkPage;
