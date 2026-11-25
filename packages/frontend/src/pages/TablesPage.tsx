import React, { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useTableStore, Table, WaiterCall } from '../store/tableStore';
import { QRCodeSVG } from 'qrcode.react';
import SystemLogo from '../components/SystemLogo';
import { ElopiaLogo } from '../components/ElopiaLogo';
import jsPDF from 'jspdf';
import { API_ENDPOINTS } from '../config/api';
import elopiaLogoPng from '../assets/elopia-logo.png';

const TablesPage: React.FC = () => {
  const user = useAuthStore((state) => state.user);
  const tables = useTableStore((state) => state.tables);
  const waiterCalls = useTableStore((state) => state.waiterCalls);
  const addTableToStore = useTableStore((state) => state.addTable);
  const callWaiterInStore = useTableStore((state) => state.callWaiter);
  const acceptCallInStore = useTableStore((state) => state.acceptCall);
  const updateTableInStore = useTableStore((state) => state.updateTable);
  const assignTableToWaiterInStore = useTableStore((state) => state.assignTableToWaiter);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ number: '' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [selectedTableForCall, setSelectedTableForCall] = useState<string | null>(null);
  const [showCallConfirmation, setShowCallConfirmation] = useState(false);
  const [showTableModal, setShowTableModal] = useState(false);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);
  const [qrTable, setQRTable] = useState<Table | null>(null);
  const [qrTableUrl, setQrTableUrl] = useState<string>(''); // Store URL for QR modal
  const [selectedWaiter, setSelectedWaiter] = useState<{ id: string; name: string } | null>(null);
  const [showWaiterModal, setShowWaiterModal] = useState(false);
  
  // SEPARATE assignments for Kitchen 1 and Kitchen 2
  const [kitchen1Assignments, setKitchen1Assignments] = useState<Record<string, string[]>>({});
  const [kitchen2Assignments, setKitchen2Assignments] = useState<Record<string, string[]>>({});

  const [selectedWaiterForCall, setSelectedWaiterForCall] = useState<typeof waiters[0] | null>(null);
  const [showCallSelectModal, setShowCallSelectModal] = useState(false);
  const [selectedKitchen, setSelectedKitchen] = useState<'kitchen1' | 'kitchen2'>('kitchen1');

  // Get current kitchen's assignments based on selected kitchen
  const getCurrentKitchenAssignments = () => {
    return selectedKitchen === 'kitchen1' ? kitchen1Assignments : kitchen2Assignments;
  };

  // Set current kitchen's assignments
  const setCurrentKitchenAssignments = (assignments: Record<string, string[]>) => {
    if (selectedKitchen === 'kitchen1') {
      setKitchen1Assignments(assignments);
    } else {
      setKitchen2Assignments(assignments);
    }
  };

  // Debug: Log tables on mount and when they change
  React.useEffect(() => {
    console.log('[TablesPage] Tables count:', tables.length);
    console.log('[TablesPage] Tables data:', tables);
    
    // AGGRESSIVE: Poll table statuses from API every 3 seconds
    const pollTableStatuses = async () => {
      try {
        const response = await fetch(API_ENDPOINTS.tables);
        if (response.ok) {
          const data = await response.json();
          const tablesFromAPI = data.data || data;
          console.log('[TablesPage] 🔄 Synced tables from API:', tablesFromAPI.length);
          
          if (Array.isArray(tablesFromAPI)) {
            useTableStore.getState().syncTablesFromAPI(tablesFromAPI);
          }
        }
      } catch (err) {
        console.error('[TablesPage] Error syncing tables:', err);
      }
    };
    
    // Poll immediately and then every 3 seconds
    pollTableStatuses();
    const interval = setInterval(pollTableStatuses, 3000);
    return () => clearInterval(interval);
  }, [tables]);

  // Load waiter assignments from API for both kitchens on mount
  React.useEffect(() => {
    const loadAssignments = async () => {
      try {
        // Load Kitchen 1 assignments
        const response1 = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments?kitchenId=kitchen1`);
        if (response1.ok) {
          const data1 = await response1.json();
          const assignments1: Record<string, string[]> = {};
          if (data1.data && Array.isArray(data1.data)) {
            data1.data.forEach((assignment: any) => {
              if (assignment.waiterId && assignment.tableIds) {
                assignments1[assignment.waiterId] = assignment.tableIds;
              }
            });
          }
          setKitchen1Assignments(assignments1);
          console.log('[LOAD] ✅ Loaded Kitchen 1 assignments:', assignments1);
        }

        // Load Kitchen 2 assignments
        const response2 = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments?kitchenId=kitchen2`);
        if (response2.ok) {
          const data2 = await response2.json();
          const assignments2: Record<string, string[]> = {};
          if (data2.data && Array.isArray(data2.data)) {
            data2.data.forEach((assignment: any) => {
              if (assignment.waiterId && assignment.tableIds) {
                assignments2[assignment.waiterId] = assignment.tableIds;
              }
            });
          }
          setKitchen2Assignments(assignments2);
          console.log('[LOAD] ✅ Loaded Kitchen 2 assignments:', assignments2);
        }
      } catch (err) {
        console.error('[LOAD] ❌ Error loading assignments:', err);
      }
    };

    loadAssignments();
  }, []);

  // Validate form
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.number.trim()) errors.number = 'Table number is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Create table
  const handleCreateTable = () => {
    if (!validateForm()) return;

    const newTable: Table = {
      id: `table-${Date.now()}`,
      number: formData.number,
      status: 'available',
    };

    addTableToStore(newTable);
    
    // Also save to API
    fetch(API_ENDPOINTS.tables, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newTable),
    }).catch((err) => console.error('Error saving table to API:', err));

    setShowModal(false);
    setFormData({ number: '' });
    setFormErrors({});

    // Auto-open the new table modal after a short delay
    setTimeout(() => {
      setSelectedTable(newTable);
      setShowTableModal(true);
    }, 300);
  };

  // Delete table
  const handleDeleteTable = (tableId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this table?')) {
      updateTableInStore(tableId, { status: 'available' });
      useTableStore.getState().deleteTable(tableId);
      
      // Also delete from API
      fetch(API_ENDPOINTS.tableById(tableId), {
        method: 'DELETE',
      }).catch((err) => console.error('Error deleting table from API:', err));
    }
  };

  // Call waiter - MODIFIED: Allow calls even without assigned waiter (show to ALL waiters)
  const handleCallWaiter = (tableId: string) => {
    const updatedTable = tables.find((t) => t.id === tableId);
    if (!updatedTable) return;

    console.log('[handleCallWaiter] 🚨 CALLING - Table:', tableId);
    
    // Find which waiter is assigned to this table
    const waiterTableAssignments = (() => {
      // Combine both kitchen assignments to find the waiter
      return { ...kitchen1Assignments, ...kitchen2Assignments };
    })();

    // Find the waiter assigned to this table
    let assignedWaiterId = null;
    for (const [waiterId, tableIds] of Object.entries(waiterTableAssignments)) {
      if ((tableIds as string[]).includes(tableId)) {
        assignedWaiterId = waiterId;
        break;
      }
    }

    console.log('[handleCallWaiter] 🎯 ASSIGNED WAITER for table', tableId, ':', assignedWaiterId || 'NONE');
    
    // ULTRA STRICT: REQUIRE waiter assignment - NO calls without assignment
    if (!assignedWaiterId) {
      console.error('[handleCallWaiter] ❌ NO WAITER ASSIGNED - BLOCKING CALL');
      alert('⚠️ Please assign a waiter to this table first!\n\nScroll down to "Waiters" section, click a waiter, and select this table.');
      return;
    }
    
    console.log('[handleCallWaiter] ✅ Creating call for assigned waiter:', assignedWaiterId);
    
    // Call waiter with REQUIRED waiter assignment
    callWaiterInStore(tableId, assignedWaiterId);
    
    setSelectedTableForCall(tableId);
    setShowCallConfirmation(true);

    // Update table status on API
    const timestamp = new Date().toLocaleTimeString();
    fetch(API_ENDPOINTS.tableById(tableId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'call-pending',
        callTime: timestamp,
      }),
    }).catch((err) => console.error('Error updating table on API:', err));

    // Auto-hide confirmation after 2 seconds
    setTimeout(() => {
      setShowCallConfirmation(false);
    }, 2000);
  };

  // Send call to specific waiter for a specific table
  const handleSendCallToWaiter = (tableId: string) => {
    if (!selectedWaiterForCall) return;

    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    console.log('[handleSendCallToWaiter] Sending call to waiter:', selectedWaiterForCall.id, 'for table:', tableId);

    // Call waiter store function with specific waiter
    callWaiterInStore(tableId, selectedWaiterForCall.id);

    // Create call with waiter assignment
    const newCall = {
      id: `call-${Date.now()}`,
      tableId,
      tableNumber: table.number,
      status: 'pending',
      timestamp: new Date().toLocaleTimeString(),
      assignedWaiterId: selectedWaiterForCall.id,
    };

    console.log('[handleSendCallToWaiter] Creating call:', newCall);

    // Save call to API
    fetch(API_ENDPOINTS.waiterCalls, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCall),
    }).catch((err) => console.error('Error saving call to API:', err));

    // Update table on API
    fetch(API_ENDPOINTS.tableById(tableId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'call-pending',
        callTime: newCall.timestamp,
      }),
    }).catch((err) => console.error('Error updating table on API:', err));

    setShowCallSelectModal(false);
    setSelectedWaiterForCall(null);
    setSelectedTableForCall(tableId);
    setShowCallConfirmation(true);

    // Auto-hide confirmation after 2 seconds
    setTimeout(() => {
      setShowCallConfirmation(false);
    }, 2000);
  };

  // Generate the canonical public URL for a table — used by both Link and QR code
  const getTableUrl = async (table: Table): Promise<string> => {
    // ULTRA-AGGRESSIVE: ALWAYS use short links, never fallback to long URLs
    try {
      const numericId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
      const tableData = btoa(JSON.stringify({ id: table.id, number: table.number }));
      
      // Store in backend
      const apiUrl = window.location.hostname === 'localhost'
        ? 'http://localhost:3001/api'
        : '/api';
      
      const response = await fetch(`${apiUrl}/link-redirects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          linkId: numericId,
          targetUrl: `/table-link/${tableData}`,
          type: 'table',
          tableId: table.id,
          tableNumber: table.number,
        }),
      });
      
      if (response.ok) {
        // Return ONLY the path (without domain) - domain will be added by browser
        const shortPath = `/l/${numericId}`;
        console.log('[TABLE URL] ✓ Generated short link:', shortPath);
        return `${window.location.origin}${shortPath}`;
      } else {
        console.error('[TABLE URL] ❌ API failed with status:', response.status);
      }
    } catch (error) {
      console.error('[TABLE URL] ❌ Error creating short link:', error);
    }
    
    // EMERGENCY FALLBACK: If backend fails, use shortest possible format
    // This should NEVER happen in production if MongoDB is working
    console.warn('[TABLE URL] ⚠️ Using fallback short link (backend unavailable)');
    const emergencyId = Date.now().toString(36);
    return `${window.location.origin}/l/${emergencyId}`;
  };

  // Copy table link to clipboard
  const handleCopyTableLink = async (table: Table) => {
    const link = await getTableUrl(table);
    navigator.clipboard.writeText(link);
    setCopiedTableId(table.id);
    setTimeout(() => setCopiedTableId(null), 2000);
  };

  // Open QR code modal
  const handleOpenQRModal = async (table: Table) => {
    setQRTable(table);
    const url = await getTableUrl(table);
    setQrTableUrl(url);
    setShowQRModal(true);
  };

  // Download QR code as LUXURY PROFESSIONAL PDF with FULL ORANGE and simplified design
  const handleDownloadQR = async (table: Table) => {
    const qrElement = document.getElementById(`qr-${table.id}`);
    if (!qrElement) return;
    
    const svg = qrElement.querySelector('svg');
    if (!svg) return;

    const tableUrl = await getTableUrl(table);

    // Create PDF (A4 size: 210mm x 297mm)
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = 210;
    const pageHeight = 297;

    // Pure white background
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pageWidth, pageHeight, 'F');

    // Load and add ELOPIA logo
    const loadLogoAndComplete = () => {
      const logoImg = new Image();
      logoImg.crossOrigin = 'anonymous';
      
      logoImg.onload = () => {
        // ========================
        // 1. HEADER - FULL ORANGE with LUXURY LOGO
        // ========================
        
        // FULL VIBRANT ORANGE header background (no gradient, no fade)
        pdf.setFillColor(249, 115, 22); // FULL primary orange
        pdf.rect(0, 0, pageWidth, 95, 'F');
        
        // LUXURY LOGO with professional shadow and framing
        const logoWidth = 90; // Larger logo for impact
        const logoHeight = (logoImg.height / logoImg.width) * logoWidth;
        const logoX = (pageWidth - logoWidth) / 2;
        const logoY = 15;
        
        const cardPadding = 8;
        const cardX = logoX - cardPadding;
        const cardY = logoY - cardPadding;
        const cardWidth = logoWidth + (cardPadding * 2);
        const cardHeight = logoHeight + (cardPadding * 2);
        
        // Professional multi-layer shadow for depth
        pdf.setFillColor(0, 0, 0);
        pdf.setGState(pdf.GState({ opacity: 0.20 }));
        pdf.rect(cardX + 4, cardY + 4, cardWidth, cardHeight, 'F');
        pdf.setGState(pdf.GState({ opacity: 0.15 }));
        pdf.rect(cardX + 3, cardY + 3, cardWidth, cardHeight, 'F');
        pdf.setGState(pdf.GState({ opacity: 0.10 }));
        pdf.rect(cardX + 2, cardY + 2, cardWidth, cardHeight, 'F');
        pdf.setGState(pdf.GState({ opacity: 0.05 }));
        pdf.rect(cardX + 1, cardY + 1, cardWidth, cardHeight, 'F');
        pdf.setGState(pdf.GState({ opacity: 1.0 }));
        
        // White luxury card background with subtle gradient effect
        pdf.setFillColor(255, 255, 255);
        pdf.rect(cardX, cardY, cardWidth, cardHeight, 'F');
        
        // Inner glow effect - soft orange
        pdf.setDrawColor(254, 215, 170); // Light orange
        pdf.setLineWidth(0.5);
        pdf.rect(cardX + 1, cardY + 1, cardWidth - 2, cardHeight - 2, 'S');
        
        // Luxury gold border (outer)
        pdf.setDrawColor(251, 191, 36); // Gold accent
        pdf.setLineWidth(2.5);
        pdf.rect(cardX, cardY, cardWidth, cardHeight, 'S');
        
        // Secondary orange border (inner accent)
        pdf.setDrawColor(249, 115, 22); // Primary orange
        pdf.setLineWidth(1.5);
        pdf.rect(cardX + 2, cardY + 2, cardWidth - 4, cardHeight - 4, 'S');
        
        // Add the ELOPIA logo
        pdf.addImage(logoImg, 'PNG', logoX, logoY, logoWidth, logoHeight);
        
        // "ELOPIA Coffee" text - BOLD and LARGE
        pdf.setTextColor(255, 255, 255); // White on orange
        pdf.setFontSize(38); // LARGE
        pdf.setFont('helvetica', 'bold');
        pdf.text('ELOPIA Coffee', 105, cardY + cardHeight + 15, { align: 'center' });

        // Continue with QR code generation
        processQRCode();
      };
      
      logoImg.onerror = () => {
        console.warn('Logo failed to load, continuing without logo');
        
        // FULL ORANGE header even without logo
        pdf.setFillColor(249, 115, 22);
        pdf.rect(0, 0, pageWidth, 95, 'F');
        
        // "ELOPIA Coffee" text only
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(48);
        pdf.setFont('helvetica', 'bold');
        pdf.text('ELOPIA', 105, 40, { align: 'center' });
        
        pdf.setFontSize(36);
        pdf.text('Coffee', 105, 65, { align: 'center' });
        
        processQRCode();
      };
      
      // Load the logo
      logoImg.src = elopiaLogoPng;
    };

    const processQRCode = () => {
      // Convert QR code to high quality image
      const svgData = new XMLSerializer().serializeToString(svg);
      const qrImg = new Image();
      
      qrImg.onload = () => {
        const canvas = document.createElement('canvas');
        const qrSize = 1200; // High resolution
        canvas.width = qrSize;
        canvas.height = qrSize;
        const ctx = canvas.getContext('2d');
        
        if (ctx) {
          // Pure white background
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, qrSize, qrSize);
          
          // Sharp QR rendering
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(qrImg, 0, 0, qrSize, qrSize);
          
          const qrImageData = canvas.toDataURL('image/png', 1.0);
          
          // ========================
          // 2. QR CODE SECTION - White card with orange borders
          // ========================
          
          const qrDisplaySize = 145;
          const qrX = (pageWidth - qrDisplaySize) / 2;
          const qrY = 110;
          
          // Shadow effect
          pdf.setFillColor(0, 0, 0);
          pdf.setGState(pdf.GState({ opacity: 0.1 }));
          pdf.rect(qrX - 13, qrY - 10, qrDisplaySize + 26, qrDisplaySize + 26, 'F');
          pdf.setGState(pdf.GState({ opacity: 1.0 }));
          
          // White card background
          pdf.setFillColor(255, 255, 255);
          pdf.rect(qrX - 12, qrY - 12, qrDisplaySize + 24, qrDisplaySize + 24, 'F');
          
          // Orange borders - multi-layer luxury
          // Outer border - Dark orange
          pdf.setDrawColor(234, 88, 12);
          pdf.setLineWidth(3);
          pdf.rect(qrX - 12, qrY - 12, qrDisplaySize + 24, qrDisplaySize + 24, 'S');
          
          // Middle border - Primary orange
          pdf.setDrawColor(249, 115, 22);
          pdf.setLineWidth(2);
          pdf.rect(qrX - 9, qrY - 9, qrDisplaySize + 18, qrDisplaySize + 18, 'S');
          
          // Add QR code
          pdf.addImage(qrImageData, 'PNG', qrX, qrY, qrDisplaySize, qrDisplaySize, undefined, 'FAST');

          // ========================
          // 3. TABLE NUMBER - HUGE and BOLD with "Table" prefix
          // ========================
          
          const tableY = qrY + qrDisplaySize + 30;
          
          // "Table" label - smaller, elegant
          pdf.setTextColor(100, 100, 100); // Gray
          pdf.setFontSize(28);
          pdf.setFont('helvetica', 'normal');
          pdf.text('Table', 105, tableY, { align: 'center' });
          
          // HUGE table number - vibrant orange
          pdf.setTextColor(249, 115, 22); // Full orange
          pdf.setFontSize(72); // Large but balanced
          pdf.setFont('helvetica', 'bold');
          pdf.text(table.number, 105, tableY + 22, { align: 'center' });

          // ========================
          // 4. FOOTER - FULL ORANGE with instruction
          // ========================
          
          const footerY = 265;
          
          // FULL VIBRANT ORANGE footer background (no gradient)
          pdf.setFillColor(249, 115, 22); // FULL orange
          pdf.rect(0, footerY, pageWidth, 32, 'F');
          
          // "Scan for Menu & Calling Waiter" - BOLD and LARGE
          pdf.setTextColor(255, 255, 255); // White on orange
          pdf.setFontSize(24); // LARGE
          pdf.setFont('helvetica', 'bold');
          pdf.text('Scan for Menu & Calling Waiter', 105, footerY + 20, { align: 'center' });
          
          // Save with professional naming
          pdf.save(`ELOPIA-Table-${table.number}-QR.pdf`);
        }
      };
      
      qrImg.onerror = () => {
        console.error('Failed to load QR code image');
        alert('Failed to generate PDF. Please try again.');
      };
      
      qrImg.src = 'data:image/svg+xml;base64,' + btoa(svgData);
    };

    // Start the process by loading logo
    loadLogoAndComplete();
  };

  // Open table modal
  const handleTableClick = (table: Table) => {
    setSelectedTable(table);
    setShowTableModal(true);
  };

  // Update selectedTable when table changes in store
  React.useEffect(() => {
    if (selectedTable && showTableModal) {
      const updatedTable = tables.find((t) => t.id === selectedTable.id);
      if (updatedTable) {
        setSelectedTable(updatedTable);
      }
    }
  }, [tables, selectedTable?.id, showTableModal]);

  // Accept call (from waiter perspective)
  const handleAcceptCall = (callId: string) => {
    acceptCallInStore(callId);
  };

  // Real waiter data would come from API - for now, initialize empty
  const [waiters, setWaiters] = useState<Array<{ id: string; name: string; status: string; tablesAssigned: number; currentOrder: string }>>([]);
  const [loadingWaiters, setLoadingWaiters] = useState(true);

  // Fetch waiters from API on component mount (ONLY waiter role) - RELOAD when kitchen assignments change
  React.useEffect(() => {
    const fetchWaiters = async () => {
      try {
        setLoadingWaiters(true);
        console.log('[FETCH-WAITERS] 📡 Fetching waiters from API...');
        
        const response = await fetch(`${API_ENDPOINTS.base}/api/users?role=waiter`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const result = await response.json();
          console.log('[FETCH-WAITERS] 📥 Raw API response:', result);
          
          if (result.data && Array.isArray(result.data)) {
            // Get current kitchen assignments
            const currentAssignments = getCurrentKitchenAssignments();
            
            // Filter to show ONLY waiter role accounts and normalize IDs
            const waitersData = result.data
              .filter((user: any) => user.role === 'waiter') // Only waiter role
              .map((user: any) => {
                // Normalize ID: Always use MongoDB _id for consistency
                const waiterId = user._id ? user._id.toString() : user.id || user.username;
                return {
                  id: waiterId,
                  _id: user._id, // Keep original for reference
                  name: `${user.firstName || user.first_name || ''} ${user.lastName || user.last_name || ''}`.trim() || user.username || 'Waiter',
                  username: user.username,
                  status: user.status === 'active' ? 'active' : 'break',
                  tablesAssigned: (currentAssignments[waiterId] || []).length,
                  currentOrder: '',
                };
              });
            console.log('[FETCH-WAITERS] ✅ Normalized waiters:', waitersData);
            console.log('[FETCH-WAITERS] 🔑 First waiter ID:', waitersData[0]?.id);
            setWaiters(waitersData);
          }
        } else {
          console.error('[FETCH-WAITERS] ❌ API error:', response.status);
        }
      } catch (error) {
        console.error('[FETCH-WAITERS] ❌ Error fetching waiters:', error);
      } finally {
        setLoadingWaiters(false);
      }
    };

    fetchWaiters();
  }, [kitchen1Assignments, kitchen2Assignments, selectedKitchen]);

  const handleWaiterClick = (waiter: typeof waiters[0]) => {
    console.log('[WAITER-CLICK] 🎯 Selected waiter:', waiter.id, waiter.name, 'Kitchen:', selectedKitchen);
    const currentAssignments = getCurrentKitchenAssignments();
    console.log('[WAITER-CLICK] 📋 Current assignments for this waiter:', currentAssignments[waiter.id] || []);
    setSelectedWaiter({ id: waiter.id, name: waiter.name });
    setShowWaiterModal(true);
  };

  const handleAssignTable = async (tableId: string) => {
    // Check which modal is open and get the correct waiter
    const waiter = showCallSelectModal ? selectedWaiterForCall : selectedWaiter;
    if (!waiter) {
      console.error('[ASSIGN] ❌ No waiter selected');
      return;
    }
    
    console.log('[ASSIGN] 🔄 Toggling table', tableId, 'for waiter', waiter.id, waiter.name, 'Kitchen:', selectedKitchen);
    
    const currentAssignments = getCurrentKitchenAssignments();
    const currentTables = currentAssignments[waiter.id] || [];
    const isAssigned = currentTables.includes(tableId);
    const newTables = isAssigned
      ? currentTables.filter((id) => id !== tableId)
      : [...currentTables, tableId];
    
    const newAssignments = {
      ...currentAssignments,
      [waiter.id]: newTables,
    };
    
    console.log('[ASSIGN]', isAssigned ? '➖ Removed' : '➕ Added', 'table', tableId);
    console.log('[ASSIGN] 📋 New assignments for', waiter.id, ':', newTables);
    console.log('[ASSIGN] 🗃️ Full assignments for', selectedKitchen, ':', newAssignments);
    
    // Update the correct kitchen's assignments
    setCurrentKitchenAssignments(newAssignments);

    // Save waiter assignment to MongoDB with kitchen information
    try {
      const assignmentData = {
        waiterId: waiter.id,
        waiterName: waiter.name,
        tableIds: newTables,
        kitchenId: selectedKitchen,
        status: 'active',
        assignedBy: user?.username || 'admin',
      };

      const response = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assignmentData),
      });

      if (response.ok) {
        console.log('[ASSIGN] ✅ Saved waiter assignment to MongoDB with kitchen:', selectedKitchen);
        // User-visible success feedback
        alert(`✅ Assignment saved successfully!\n\nWaiter: ${waiter.name}\nKitchen: ${selectedKitchen === 'kitchen1' ? '1st Kitchen' : '2nd Kitchen'}\nTables: ${newTables.join(', ')}`);
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('[ASSIGN] ❌ Failed to save waiter assignment');
        // User-visible error feedback
        alert(`❌ Failed to save assignment!\n\nPlease try again. If the problem persists, contact support.`);
      }
    } catch (error) {
      console.error('[ASSIGN] ❌ Error saving waiter assignment:', error);
      // User-visible error feedback for network/system errors
      alert(`❌ Error saving assignment!\n\nNetwork error or system unavailable. Please check your connection and try again.`);
    }
  };

  const getWaiterAssignedTables = (waiterId: string): string[] => {
    const currentAssignments = getCurrentKitchenAssignments();
    return currentAssignments[waiterId] || [];
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, { bg: string; text: string; border: string }> = {
      available: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      occupied: { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      'call-pending': { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
      'call-accepted': { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300' },
    };
    return colors[status] || colors.available;
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      available: 'Available',
      occupied: 'Occupied',
      'call-pending': '<svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg> Call Pending',
      'call-accepted': 'Call Accepted',
    };
    return labels[status] || status;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-slate-50 pb-24">
      <div className="max-w-7xl mx-auto px-2 lg:px-4">
        {/* 🏆 ELOPIA COFFEE - Professional Header */}
        <div className="py-2 lg:py-6 mb-2 lg:mb-6 border-b border-gray-200">
          <div className="bg-white rounded-lg p-2 shadow-sm border border-gray-100 lg:p-4 lg:rounded-xl">
            <div className="flex items-center justify-between gap-3 lg:gap-6">
              {/* ELOPIA Logo - Left */}
              <div className="flex-shrink-0">
                <ElopiaLogo size="md" showGlow />
              </div>
              {/* Title - Center */}
              <div className="flex-1 text-center">
                <h1 className="text-sm font-black bg-gradient-to-r from-orange-600 to-orange-600 bg-clip-text text-transparent lg:text-3xl">Table Management</h1>
                <p className="text-[9px] text-gray-600 font-medium lg:text-sm">ELOPIA Coffee - Manage tables & seating</p>
              </div>
              {/* Icon - Right */}
              <div className="p-1.5 bg-gradient-to-br from-orange-600 to-orange-700 rounded-lg flex-shrink-0 lg:p-2.5 shadow-lg">
                <svg className="w-3.5 h-3.5 text-white lg:w-6 lg:h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Add Table Button - Right Aligned */}
        <div className="flex justify-end mb-2 lg:mb-4">
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 lg:px-4 lg:py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold text-[10px] lg:text-sm rounded-lg shadow-sm transition-all"
          >
            <span className="text-base lg:text-lg">+</span>
            <span>Add Table</span>
          </button>
        </div>

        {/* Stats Cards - Ultra Compact */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-2 lg:gap-4 lg:mb-6">
          <div className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-lg p-2 border border-gray-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-gray-600 text-[9px] font-bold uppercase lg:text-xs">Total</p>
            <p className="text-lg font-bold text-gray-900 mt-0.5 lg:text-3xl lg:mt-1">{tables.length}</p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-orange-700 text-[9px] font-bold uppercase lg:text-xs">Available</p>
            <p className="text-lg font-bold text-orange-600 mt-0.5 lg:text-3xl lg:mt-1">
              {tables.filter((t) => t.status === 'available').length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-orange-700 text-[9px] font-bold uppercase lg:text-xs">Calls</p>
            <p className="text-lg font-bold text-orange-600 mt-0.5 lg:text-3xl lg:mt-1">
              {waiterCalls.filter((c) => c.status === 'pending').length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-50 rounded-lg p-2 border border-orange-200 shadow-sm lg:p-3 lg:rounded-xl">
            <p className="text-orange-700 text-[9px] font-bold uppercase lg:text-xs">Active</p>
            <p className="text-lg font-bold text-orange-600 mt-0.5 lg:text-3xl lg:mt-1">
              {waiterCalls.filter((c) => c.status === 'accepted').length}
            </p>
          </div>
        </div>

        {/* Tables List - Professional Linear Layout */}
        <div>
          <p className="text-[9px] font-bold text-gray-900 uppercase tracking-widest mb-1.5 lg:text-sm lg:mb-3">Restaurant Tables</p>
          {tables.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 p-8 lg:p-12 text-center">
              <div className="text-5xl mb-4"><svg className="w-20 h-20 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg></div>
              <p className="text-gray-600 font-semibold mb-2">No tables yet</p>
              <p className="text-gray-500 text-sm mb-6">Create your first table to get started</p>
              <button
                onClick={() => setShowModal(true)}
                className="px-6 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg transition-all"
              >
                + Create Table
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {tables.map((table) => {
                const statusColor = getStatusColor(table.status);
                return (
                  <div
                    key={table.id}
                    onClick={() => handleTableClick(table)}
                    className="bg-white rounded-lg border border-gray-200 shadow-sm hover:shadow-md transition-all overflow-hidden cursor-pointer hover:border-orange-400"
                  >
                    {/* Professional Horizontal List Item */}
                    <div className="flex items-center justify-between p-4 lg:p-5 gap-4">
                      {/* Left Section - Table Number and Status */}
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        {/* Table Number Badge */}
                        <div className={`flex-shrink-0 w-16 h-16 rounded-lg flex items-center justify-center shadow-md ${statusColor.bg}`}>
                          <p className={`text-3xl font-black ${statusColor.text}`}>
                            {table.number}
                          </p>
                        </div>

                        {/* Table Info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-gray-600 font-semibold uppercase tracking-wider mb-1">Table Number</p>
                          <p className="text-xl font-bold text-gray-900">Table {table.number}</p>
                          
                          {/* Assigned Waiter Display - ULTRA AGGRESSIVE */}
                          {(() => {
                            // Find which waiter is assigned to this table (check both kitchens)
                            let assignedWaiterInfo = null;
                            let assignedKitchen = null;
                            
                            // Check Kitchen 1
                            for (const [waiterId, tableIds] of Object.entries(kitchen1Assignments)) {
                              if ((tableIds as string[]).includes(table.id)) {
                                const waiter = waiters.find(w => w.id === waiterId);
                                if (waiter) {
                                  assignedWaiterInfo = waiter;
                                  assignedKitchen = 'kitchen1';
                                }
                                break;
                              }
                            }
                            
                            // Check Kitchen 2 if not found
                            if (!assignedWaiterInfo) {
                              for (const [waiterId, tableIds] of Object.entries(kitchen2Assignments)) {
                                if ((tableIds as string[]).includes(table.id)) {
                                  const waiter = waiters.find(w => w.id === waiterId);
                                  if (waiter) {
                                    assignedWaiterInfo = waiter;
                                    assignedKitchen = 'kitchen2';
                                  }
                                  break;
                                }
                              }
                            }
                            
                            if (assignedWaiterInfo) {
                              return (
                                <p className={`text-xs font-semibold mt-1 ${
                                  assignedKitchen === 'kitchen1' ? 'text-orange-600' : 'text-blue-600'
                                }`}>
                                  <svg className="w-3 h-3 inline mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                                  {assignedWaiterInfo.name} ({assignedKitchen === 'kitchen1' ? '1st Kitchen' : '2nd Kitchen'})
                                </p>
                              );
                            } else {
                              return (
                                <p className="text-xs text-red-600 font-semibold mt-1">
                                  <svg className="w-3 h-3 inline mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>No waiter assigned
                                </p>
                              );
                            }
                          })()}
                          
                          {/* Status Label */}
                          <div className="mt-2">
                            <p className={`text-xs font-semibold uppercase tracking-wider ${statusColor.text}`}>
                              {getStatusLabel(table.status)}
                            </p>
                            {table.status === 'call-pending' && table.callTime && (
                              <p className="text-xs text-orange-600 mt-1"><svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg> Called at: {table.callTime}</p>
                            )}
                            {table.status === 'call-accepted' && table.acceptedTime && (
                              <p className="text-xs text-orange-600 mt-1"><svg className="w-3 h-3 inline mr-1" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>Accepted at: {table.acceptedTime}</p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Middle Section - Quick Actions - Always Visible */}
                      <div className="flex items-center gap-2 px-4 flex-shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyTableLink(table);
                          }}
                          className={`px-3 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shadow-sm ${
                            copiedTableId === table.id
                              ? 'bg-orange-500 text-white'
                              : 'bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-300'
                          }`}
                        >
                          <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.102m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg> {copiedTableId === table.id ? 'Copied!' : 'Link'}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenQRModal(table);
                          }}
                          className="px-3 py-2 bg-orange-100 hover:bg-orange-200 text-orange-700 border border-orange-300 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shadow-sm"
                        >
                          <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg> QR
                        </button>
                        <button
                          onClick={(e) => handleDeleteTable(table.id, e)}
                          className="px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 border border-red-300 rounded-lg text-sm font-semibold transition-all whitespace-nowrap shadow-sm hover:shadow-md"
                          title="Delete table"
                        >
                          <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg> Delete
                        </button>
                      </div>

                      {/* Right Section - Call Button */}
                      <div className="flex-shrink-0 ml-3">
                        {(table.status === 'available' || table.status === 'occupied' || table.status === 'ready-to-call') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCallWaiter(table.id);
                            }}
                            className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold rounded-lg text-sm shadow-md hover:shadow-lg transition-all whitespace-nowrap"
                          >
                            <svg className="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg> Call
                          </button>
                        )}
                        {table.status === 'call-pending' && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              
                              alert('Reset button clicked for Table ' + table.number);
                              console.log('[RESET] 🔄🔄🔄 ULTRA AGGRESSIVE RESET for table:', table.id, table.number);
                              
                              // ULTRA AGGRESSIVE: Fetch ALL calls from API and delete matching ones
                              try {
                                const response = await fetch(API_ENDPOINTS.waiterCalls);
                                if (response.ok) {
                                  const data = await response.json();
                                  const allCalls = data.data || [];
                                  console.log('[RESET] 📞 Total calls in API:', allCalls.length);
                                  console.log('[RESET] 📞 All calls:', allCalls);
                                  
                                  // Find ALL calls for this table (any status)
                                  const callsForThisTable = allCalls.filter(c => c.tableId === table.id);
                                  console.log('[RESET] 🎯 Calls for this table (', table.id, '):', callsForThisTable.length);
                                  console.log('[RESET] 🎯 Matching calls:', callsForThisTable);
                                  
                                  if (callsForThisTable.length === 0) {
                                    alert('No calls found for this table!');
                                  }
                                  
                                  // Delete each call
                                  for (const call of callsForThisTable) {
                                    console.log('[RESET] 🗑️ Deleting call:', call.id);
                                    
                                    // Delete from API FIRST (await completion)
                                    const deleteResponse = await fetch(API_ENDPOINTS.waiterCallById(call.id), {
                                      method: 'DELETE',
                                    });
                                    
                                    if (deleteResponse.ok) {
                                      console.log('[RESET] ✅✅✅ Call', call.id, 'DELETED from API');
                                    } else {
                                      console.error('[RESET] ❌ Failed to delete call:', deleteResponse.status);
                                    }
                                    
                                    // Then delete from local store
                                    useTableStore.getState().completeCall(call.id);
                                  }
                                  
                                  // ULTRA AGGRESSIVE: Force IMMEDIATE re-fetch from API (no timeout)
                                  console.log('[RESET] 🔄🔄🔄 FORCING IMMEDIATE SYNC FROM API');
                                  const syncResponse = await fetch(API_ENDPOINTS.waiterCalls);
                                  if (syncResponse.ok) {
                                    const syncData = await syncResponse.json();
                                    const freshCalls = syncData.data || [];
                                    console.log('[RESET] 📞 Fresh calls from API:', freshCalls.length);
                                    
                                    // Force update the store with fresh data
                                    useTableStore.setState({ 
                                      waiterCalls: freshCalls,
                                      tables: useTableStore.getState().tables
                                    });
                                    console.log('[RESET] ✅✅✅ FORCED SYNC COMPLETE - Store updated!');
                                  }
                                  
                                  console.log('[RESET] ✅ All calls deleted for table:', table.id);
                                  alert('Deleted ' + callsForThisTable.length + ' call(s) for Table ' + table.number);
                                } else {
                                  console.error('[RESET] ❌ Failed to fetch calls');
                                  alert('Failed to fetch calls from API');
                                }
                              } catch (err) {
                                console.error('[RESET] ❌ Error fetching/deleting calls:', err);
                                alert('Error: ' + err.message);
                              }
                              
                              // Reset table status back to ready-to-call (not just available)
                              updateTableInStore(table.id, {
                                status: 'available',
                                callTime: undefined,
                                acceptedTime: undefined,
                              });
                              
                              // Also update API to keep in sync
                              fetch(API_ENDPOINTS.tableById(table.id), {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  status: 'available',
                                  callTime: undefined,
                                  acceptedTime: undefined,
                                }),
                              }).catch((err) => console.error('[RESET] Error resetting table on API:', err));
                              
                              console.log('[RESET] ✅✅✅ RESET COMPLETE - Table status: available (ready for new calls)');
                            }}
                            className="px-4 py-2 bg-orange-400 hover:bg-orange-500 text-gray-900 font-bold rounded-lg text-sm transition-all whitespace-nowrap"
                          >
                            🔄 Reset
                          </button>
                        )}
                        {table.status === 'call-accepted' && (
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              
                              alert('Resetting Table ' + table.number);
                              console.log('[RESET-ACCEPTED] 🔄 Resetting accepted table:', table.id);
                              
                              // ULTRA AGGRESSIVE: Fetch ALL calls and delete matching ones
                              try {
                                const response = await fetch(API_ENDPOINTS.waiterCalls);
                                if (response.ok) {
                                  const data = await response.json();
                                  const allCalls = data.data || [];
                                  const callsForThisTable = allCalls.filter(c => c.tableId === table.id);
                                  
                                  // Delete each call
                                  for (const call of callsForThisTable) {
                                    console.log('[RESET-ACCEPTED] 🗑️ Deleting call:', call.id);
                                    
                                    // Delete from API
                                    await fetch(API_ENDPOINTS.waiterCallById(call.id), {
                                      method: 'DELETE',
                                    });
                                    
                                    // Delete from local store
                                    useTableStore.getState().completeCall(call.id);
                                  }
                                  
                                  // Force sync
                                  const syncResponse = await fetch(API_ENDPOINTS.waiterCalls);
                                  if (syncResponse.ok) {
                                    const syncData = await syncResponse.json();
                                    useTableStore.setState({ 
                                      waiterCalls: syncData.data || [],
                                      tables: useTableStore.getState().tables
                                    });
                                  }
                                }
                              } catch (err) {
                                console.error('[RESET-ACCEPTED] ❌ Error:', err);
                              }
                              
                              // Reset table to available
                              updateTableInStore(table.id, {
                                status: 'available',
                                callTime: undefined,
                                acceptedTime: undefined,
                              });
                              
                              fetch(API_ENDPOINTS.tableById(table.id), {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  status: 'available',
                                  callTime: undefined,
                                  acceptedTime: undefined,
                                }),
                              }).catch((err) => console.error('[RESET-ACCEPTED] Error:', err));
                              
                              console.log('[RESET-ACCEPTED] ✅ RESET COMPLETE');
                            }}
                            className="px-4 py-2 bg-orange-400 hover:bg-orange-500 text-gray-900 font-bold rounded-lg text-sm transition-all whitespace-nowrap"
                          >
                            🔄 Reset
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Professional Dual-Kitchen Waiters Section */}
        <div className="mt-12 mb-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-orange-600 to-orange-700 rounded-xl shadow-lg">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
              </svg>
            </div>
            <div>
              <h2 className="text-2xl lg:text-3xl font-bold text-gray-900">Waiters Assignment</h2>
              <p className="text-sm text-gray-600 mt-1">Staff availability & kitchen assignments</p>
            </div>
          </div>

          {/* SIDE-BY-SIDE Kitchen Assignment Sections */}
          {loadingWaiters ? (
            <div className="bg-white rounded-2xl border-2 border-gray-100 p-8 text-center">
              <div className="text-3xl mb-3">⏳</div>
              <p className="text-gray-600 font-semibold">Loading waiters...</p>
            </div>
          ) : waiters.length === 0 ? (
            <div className="bg-white rounded-2xl border-2 border-dashed border-gray-300 p-8 text-center">
              <div className="text-5xl mb-4">👤</div>
              <p className="text-gray-600 font-semibold mb-2">No waiters available</p>
              <p className="text-gray-500 text-sm">Create waiter accounts in the admin panel to assign tables</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* KITCHEN 1 SECTION */}
              <div className="rounded-2xl border-4 border-orange-400 bg-gradient-to-br from-orange-50 to-white p-6 shadow-xl">
                {/* Kitchen 1 Header */}
                <div className="mb-6 pb-4 border-b-2 border-orange-300">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-orange-500 animate-pulse"></div>
                    <h3 className="text-2xl font-bold text-orange-900">1st Kitchen Waiters</h3>
                  </div>
                  <p className="text-sm text-orange-700 mt-2 ml-7">Click waiter to assign tables for 1st Kitchen</p>
                </div>
                
                {/* Kitchen 1 Waiters List */}
                <div className="space-y-3">
                  {waiters.map((waiter) => {
                    const assignedTables = kitchen1Assignments[waiter.id] || [];
                    return (
                      <div
                        key={`k1-${waiter.id}`}
                        onClick={() => {
                          setSelectedKitchen('kitchen1');
                          handleWaiterClick(waiter);
                        }}
                        className="bg-white rounded-lg border-2 border-orange-200 shadow-sm hover:shadow-md hover:border-orange-400 hover:bg-orange-50 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between p-4 gap-4">
                          {/* Waiter Info */}
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {/* Avatar */}
                            <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md bg-gradient-to-br from-orange-400 to-orange-600">
                              {waiter.name.charAt(0)}
                            </div>
                            
                            {/* Name */}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-gray-900 text-base truncate">{waiter.name}</h4>
                              <p className="text-sm text-orange-600">1st Kitchen</p>
                            </div>
                          </div>

                          {/* Tables Count */}
                          <div className="text-center px-3">
                            <p className="text-xs text-gray-600 font-semibold uppercase mb-1">Tables</p>
                            <p className="text-2xl font-black text-orange-600">{assignedTables.length}</p>
                          </div>

                          {/* Assigned Tables Preview */}
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {assignedTables.length > 0 ? (
                              <div className="flex gap-1">
                                {assignedTables.slice(0, 2).map((tableId) => {
                                  const table = tables.find((t) => t.id === tableId);
                                  return (
                                    <span key={tableId} className="px-2 py-1 rounded text-xs font-bold bg-orange-100 text-orange-700">
                                      T{table?.number}
                                    </span>
                                  );
                                })}
                                {assignedTables.length > 2 && (
                                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-bold">
                                    +{assignedTables.length - 2}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400 font-semibold">None</span>
                            )}
                          </div>

                          {/* Arrow */}
                          <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* KITCHEN 2 SECTION */}
              <div className="rounded-2xl border-4 border-blue-400 bg-gradient-to-br from-blue-50 to-white p-6 shadow-xl">
                {/* Kitchen 2 Header */}
                <div className="mb-6 pb-4 border-b-2 border-blue-300">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full bg-blue-500 animate-pulse"></div>
                    <h3 className="text-2xl font-bold text-blue-900">2nd Kitchen Waiters</h3>
                  </div>
                  <p className="text-sm text-blue-700 mt-2 ml-7">Click waiter to assign tables for 2nd Kitchen</p>
                </div>
                
                {/* Kitchen 2 Waiters List */}
                <div className="space-y-3">
                  {waiters.map((waiter) => {
                    const assignedTables = kitchen2Assignments[waiter.id] || [];
                    return (
                      <div
                        key={`k2-${waiter.id}`}
                        onClick={() => {
                          setSelectedKitchen('kitchen2');
                          handleWaiterClick(waiter);
                        }}
                        className="bg-white rounded-lg border-2 border-blue-200 shadow-sm hover:shadow-md hover:border-blue-400 hover:bg-blue-50 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between p-4 gap-4">
                          {/* Waiter Info */}
                          <div className="flex items-center gap-3 flex-1 min-w-0">
                            {/* Avatar */}
                            <div className="flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md bg-gradient-to-br from-blue-400 to-blue-600">
                              {waiter.name.charAt(0)}
                            </div>
                            
                            {/* Name */}
                            <div className="flex-1 min-w-0">
                              <h4 className="font-bold text-gray-900 text-base truncate">{waiter.name}</h4>
                              <p className="text-sm text-blue-600">2nd Kitchen</p>
                            </div>
                          </div>

                          {/* Tables Count */}
                          <div className="text-center px-3">
                            <p className="text-xs text-gray-600 font-semibold uppercase mb-1">Tables</p>
                            <p className="text-2xl font-black text-blue-600">{assignedTables.length}</p>
                          </div>

                          {/* Assigned Tables Preview */}
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {assignedTables.length > 0 ? (
                              <div className="flex gap-1">
                                {assignedTables.slice(0, 2).map((tableId) => {
                                  const table = tables.find((t) => t.id === tableId);
                                  return (
                                    <span key={tableId} className="px-2 py-1 rounded text-xs font-bold bg-blue-100 text-blue-700">
                                      T{table?.number}
                                    </span>
                                  );
                                })}
                                {assignedTables.length > 2 && (
                                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs font-bold">
                                    +{assignedTables.length - 2}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400 font-semibold">None</span>
                            )}
                          </div>

                          {/* Arrow */}
                          <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Call Confirmation Notification */}
        {showCallConfirmation && selectedTableForCall && (
          <div className="fixed bottom-24 right-4 p-4 bg-orange-50 border-2 border-orange-300 rounded-2xl shadow-2xl animate-bounce z-40">
            <div className="flex items-center gap-3">
              <div className="text-3xl">📞</div>
              <div>
                <p className="text-orange-900 font-bold">Waiter Called!</p>
                <p className="text-orange-700 text-xs">A waiter has been notified</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table Details Modal */}
      {showTableModal && selectedTable && (
        <div className="fixed inset-0 bg-gradient-to-br from-gray-50 to-white z-50 flex flex-col overflow-hidden">
          {/* Header Section */}
          <div className="relative overflow-hidden border-b-2 border-gray-100">
            <div className="absolute inset-0 bg-gradient-to-r from-orange-600 via-orange-600 to-orange-600"></div>
            
            {/* Content */}
            <div className="relative px-6 lg:px-12 py-12 lg:py-16">
              <div className="max-w-4xl mx-auto">
                {/* Service Label */}
                <div className="inline-flex items-center gap-2 mb-4 lg:mb-6">
                  <div className="w-2 h-2 rounded-full bg-white opacity-70"></div>
                  <p className="text-white text-xs lg:text-sm font-semibold tracking-widest uppercase opacity-90">TABLE SERVICE MANAGEMENT</p>
                </div>

                {/* Title and Status Row */}
                <div className="flex items-end justify-between gap-6 lg:gap-8">
                  <div className="flex-1">
                    <p className="text-orange-100 text-sm lg:text-base font-medium mb-2 lg:mb-3">Table Number</p>
                    <h1 className="text-5xl lg:text-7xl font-black text-white leading-tight">
                      {selectedTable.number}
                    </h1>
                  </div>
                  
                  {/* Status Badge */}
                  <div className={`px-6 lg:px-8 py-3 lg:py-4 rounded-full font-bold text-sm lg:text-base whitespace-nowrap flex items-center gap-2 ${
                    selectedTable.status === 'available' ? 'bg-white text-orange-600 shadow-lg' :
                    selectedTable.status === 'occupied' ? 'bg-white text-orange-600 shadow-lg' :
                    selectedTable.status === 'call-pending' ? 'bg-orange-100 text-orange-700 shadow-lg' :
                    'bg-white text-orange-600 shadow-lg'
                  }`}>
                    <span className="w-2 h-2 rounded-full bg-current"></span>
                    {getStatusLabel(selectedTable.status)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto px-6 lg:px-12 py-8 lg:py-12 flex items-center justify-center">
            <div className="w-full max-w-2xl space-y-8 lg:space-y-12">
              {/* Info Cards Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Current Status Card */}
                <div className="bg-white rounded-3xl p-6 lg:p-8 border-2 border-gray-200 shadow-lg hover:shadow-xl transition-all">
                  <p className="text-xs lg:text-sm font-bold text-gray-500 uppercase tracking-widest mb-3 lg:mb-4">Current Status</p>
                  <div className="flex items-baseline gap-2">
                    <span className={`text-4xl lg:text-5xl font-black ${
                      selectedTable.status === 'available' ? 'text-orange-600' :
                      selectedTable.status === 'occupied' ? 'text-orange-600' :
                      selectedTable.status === 'call-pending' ? 'text-orange-600' :
                      'text-orange-600'
                    }`}>
                      {getStatusLabel(selectedTable.status)}
                    </span>
                  </div>
                </div>

                {/* Timeline Info */}
                <div className="bg-white rounded-3xl p-6 lg:p-8 border-2 border-gray-200 shadow-lg hover:shadow-xl transition-all space-y-4">
                  {selectedTable.callTime && (
                    <div>
                      <p className="text-xs lg:text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">Called At</p>
                      <p className="text-lg lg:text-xl font-semibold text-gray-900">{selectedTable.callTime}</p>
                    </div>
                  )}
                  {selectedTable.acceptedTime && (
                    <div className="pt-2 lg:pt-4 border-t-2 border-gray-200">
                      <p className="text-xs lg:text-sm font-bold text-orange-600 uppercase tracking-widest mb-2">✓ Accepted At</p>
                      <p className="text-lg lg:text-xl font-semibold text-orange-700">{selectedTable.acceptedTime}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Button Section */}
              <div className="flex justify-center pt-4 lg:pt-8">
                {(selectedTable.status === 'available' || selectedTable.status === 'occupied') && (
                  <button
                    onClick={() => handleCallWaiter(selectedTable.id)}
                    className="group relative w-full max-w-sm h-32 lg:h-40 rounded-3xl bg-gradient-to-br from-red-500 via-red-600 to-red-700 hover:from-red-600 hover:via-red-700 hover:to-red-800 text-white font-black shadow-2xl hover:shadow-3xl transition-all transform hover:scale-105 active:scale-95 duration-200 flex flex-col items-center justify-center gap-3 lg:gap-4 overflow-hidden"
                  >
                    {/* Background animation */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-200" style={{ transform: 'skewX(-20deg)' }}></div>
                    
                    {/* Content */}
                    <div className="relative z-10 flex flex-col items-center">
                      <span className="text-5xl lg:text-6xl leading-none">📞</span>
                      <span className="text-lg lg:text-2xl font-bold mt-2 lg:mt-3">Call Waiter</span>
                    </div>
                  </button>
                )}

                {selectedTable.status === 'call-pending' && (
                  <div className="w-full max-w-sm h-32 lg:h-40 rounded-3xl bg-gradient-to-br from-orange-300 to-orange-500 text-gray-900 font-black shadow-2xl flex flex-col items-center justify-center gap-3 lg:gap-4 border-4 border-orange-600 animate-pulse">
                    <span className="text-5xl lg:text-6xl">⏳</span>
                    <span className="text-lg lg:text-2xl">Waiter Called...</span>
                  </div>
                )}

                {selectedTable.status === 'call-accepted' && (
                  <button
                    onClick={() => {
                      // Reset table to available status when order is complete
                      console.log('[Order Complete] Resetting table:', selectedTable.id);
                      updateTableInStore(selectedTable.id, { 
                        status: 'available',
                        callTime: undefined,
                        acceptedTime: undefined,
                      });
                      // Delay closing modal to ensure state updates
                      setTimeout(() => {
                        setShowTableModal(false);
                      }, 300);
                    }}
                    className="group relative w-full max-w-sm h-32 lg:h-40 rounded-3xl bg-gradient-to-br from-orange-400 to-orange-600 hover:from-orange-500 hover:to-orange-700 text-white font-black shadow-2xl hover:shadow-3xl transition-all transform hover:scale-105 active:scale-95 duration-200 flex flex-col items-center justify-center gap-3 lg:gap-4 border-4 border-orange-700 overflow-hidden cursor-pointer"
                  >
                    {/* Background animation */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent opacity-0 group-hover:opacity-20 transition-opacity duration-200" style={{ transform: 'skewX(-20deg)' }}></div>
                    
                    {/* Content */}
                    <div className="relative z-10 flex flex-col items-center">
                      <span className="text-5xl lg:text-6xl leading-none">✓</span>
                      <span className="text-lg lg:text-2xl font-bold mt-2 lg:mt-3">Order Complete</span>
                    </div>
                  </button>
                )}
              </div>

              {/* Close hint */}
              <div className="text-center">
                <p className="text-xs lg:text-sm text-gray-400 font-medium">Click outside to close</p>
              </div>
            </div>
          </div>

          {/* Click outside to close */}
          <div
            className="fixed inset-0 -z-10"
            onClick={() => setShowTableModal(false)}
          ></div>
        </div>
      )}

      {/* QR Code Modal */}
      {showQRModal && qrTable && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
            {/* Compact Header */}
            <div className="bg-gradient-to-r from-orange-600 to-orange-700 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">Table {qrTable.number}</h2>
                <p className="text-orange-100 text-xs mt-0.5">Scan to order</p>
              </div>
              <button
                onClick={() => setShowQRModal(false)}
                className="text-white hover:bg-orange-500 rounded-lg w-8 h-8 flex items-center justify-center transition-all"
              >
                ✕
              </button>
            </div>

            {/* Compact Content */}
            <div className="p-6">
              {/* QR Code - Compact */}
              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-4 mb-4">
                <div className="bg-white rounded-lg p-3 flex justify-center border-2 border-orange-100">
                  <div id={`qr-${qrTable.id}`}>
                    <QRCodeSVG
                      value={qrTableUrl}
                      size={200}
                      level="H"
                      includeMargin={true}
                      fgColor="#111827"
                      bgColor="#FFFFFF"
                    />
                  </div>
                </div>
                {/* Show the URL under the QR so it's verifiable */}
                <p className="text-center text-[10px] text-gray-400 mt-2 break-all px-2 font-mono">
                  {qrTableUrl}
                </p>
              </div>

              {/* Compact Info */}
              <div className="bg-orange-50 rounded-lg p-3 mb-4 border border-orange-200">
                <div className="flex items-center gap-2">
                  <span className="text-xl">📱</span>
                  <p className="text-orange-800 text-xs leading-relaxed">
                    <strong className="font-semibold">Scan with phone camera</strong> to view menu & order
                  </p>
                </div>
              </div>

              {/* Compact Action Buttons */}
              <div className="space-y-2">
                <button
                  onClick={() => handleDownloadQR(qrTable)}
                  className="w-full px-4 py-3 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <span className="text-lg">⬇️</span>
                  <span>Download PDF (Print)</span>
                </button>

                <button
                  onClick={() => {
                    navigator.clipboard.writeText(qrTableUrl);
                    alert('✓ Link copied!');
                  }}
                  className="w-full px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-lg transition-all flex items-center justify-center gap-2"
                >
                  <span>🔗</span>
                  <span>Copy Link</span>
                </button>
              </div>

              {/* Compact Footer */}
              <p className="text-center text-xs text-gray-500 mt-4">Print size: 8"×10" recommended</p>
            </div>
          </div>
        </div>
      )}

      {/* Waiter Section */}
      {/* Waiter Assignment Modal */}
      {showWaiterModal && selectedWaiter && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl">
            {/* Modal Header */}
            <div className={`p-6 flex items-center justify-between ${
              selectedKitchen === 'kitchen1'
                ? 'bg-gradient-to-r from-orange-600 to-orange-700'
                : 'bg-gradient-to-r from-blue-600 to-blue-700'
            }`}>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center font-bold text-lg" style={{
                  color: selectedKitchen === 'kitchen1' ? '#ea580c' : '#2563eb'
                }}>
                  {selectedWaiter.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedWaiter.name}</h2>
                  <p className="text-white text-sm flex items-center gap-2">
                    <span className="px-2 py-1 bg-white bg-opacity-20 rounded text-xs font-bold">
                      {selectedKitchen === 'kitchen1' ? '1st Kitchen' : '2nd Kitchen'}
                    </span>
                    Assign Tables
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowWaiterModal(false)}
                className={`text-white rounded-lg p-2 transition-all ${
                  selectedKitchen === 'kitchen1' ? 'hover:bg-orange-600' : 'hover:bg-blue-600'
                }`}
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 max-h-96 overflow-y-auto">
              {/* 🔥 CURRENT ASSIGNMENTS DISPLAY - Professional & Aggressive */}
              <div className="mb-6 bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-5 border-2 border-gray-200">
                <div className="flex items-center gap-2 mb-4">
                  <svg className="w-5 h-5 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z"/>
                    <path fillRule="evenodd" d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd"/>
                  </svg>
                  <h3 className="text-base font-bold text-gray-900">Current Assignments</h3>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  {/* Kitchen 1 Assignments */}
                  <div className="bg-white rounded-lg p-4 border-2 border-orange-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 bg-orange-100 rounded-lg flex items-center justify-center">
                        <span className="text-orange-600 font-bold text-sm">K1</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-orange-700">1st Kitchen</p>
                        <p className="text-xs text-gray-500">
                          {kitchen1Assignments[selectedWaiter.id]?.length || 0} tables
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {kitchen1Assignments[selectedWaiter.id]?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {kitchen1Assignments[selectedWaiter.id].map((tableId: string) => {
                            const table = tables.find(t => t.id === tableId);
                            return table ? (
                              <span key={tableId} className="px-2 py-1 bg-orange-100 text-orange-700 rounded-md text-xs font-semibold">
                                T{table.number}
                              </span>
                            ) : null;
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic">No tables assigned</p>
                      )}
                    </div>
                  </div>

                  {/* Kitchen 2 Assignments */}
                  <div className="bg-white rounded-lg p-4 border-2 border-blue-200">
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                        <span className="text-blue-600 font-bold text-sm">K2</span>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-blue-700">2nd Kitchen</p>
                        <p className="text-xs text-gray-500">
                          {kitchen2Assignments[selectedWaiter.id]?.length || 0} tables
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {kitchen2Assignments[selectedWaiter.id]?.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {kitchen2Assignments[selectedWaiter.id].map((tableId: string) => {
                            const table = tables.find(t => t.id === tableId);
                            return table ? (
                              <span key={tableId} className="px-2 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-semibold">
                                T{table.number}
                              </span>
                            ) : null;
                          })}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic">No tables assigned</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Total Summary */}
                <div className="mt-4 pt-3 border-t border-gray-300 flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-600">Total Tables Assigned:</span>
                  <span className="text-sm font-bold text-gray-900">
                    {(kitchen1Assignments[selectedWaiter.id]?.length || 0) + 
                     (kitchen2Assignments[selectedWaiter.id]?.length || 0)} tables
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Available Tables</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {tables.map((table) => {
                    const isAssignedToMe = getWaiterAssignedTables(selectedWaiter.id).includes(table.id);
                    
                    // Check if table is assigned to ANOTHER waiter in THIS kitchen
                    const currentKitchenAssignments = getCurrentKitchenAssignments();
                    let assignedToOtherWaiter = null;
                    for (const [waiterId, assignedTables] of Object.entries(currentKitchenAssignments)) {
                      if (waiterId !== selectedWaiter.id && (assignedTables as string[]).includes(table.id)) {
                        // Find waiter name
                        const otherWaiter = waiters.find(w => w.id === waiterId);
                        assignedToOtherWaiter = otherWaiter?.name || 'Another Waiter';
                        break;
                      }
                    }
                    
                    const isDisabled = !!assignedToOtherWaiter;
                    
                    return (
                      <button
                        key={table.id}
                        onClick={() => !isDisabled && handleAssignTable(table.id)}
                        disabled={isDisabled}
                        className={`p-4 rounded-xl font-bold text-lg transition-all border-2 ${
                          isDisabled
                            ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed opacity-60'
                            : isAssignedToMe
                            ? (selectedKitchen === 'kitchen1' 
                                ? 'bg-orange-600 text-white border-orange-700 shadow-lg'
                                : 'bg-blue-600 text-white border-blue-700 shadow-lg')
                            : 'bg-gray-100 text-gray-900 border-gray-300 hover:border-' + (selectedKitchen === 'kitchen1' ? 'orange' : 'blue') + '-400'
                        }`}
                      >
                        {isDisabled ? (
                          <div className="flex flex-col items-center">
                            <span className="text-sm">Table {table.number}</span>
                            <span className="text-xs mt-1">Assigned to {assignedToOtherWaiter}</span>
                          </div>
                        ) : (
                          <>{isAssignedToMe && '✓ '}Table {table.number}</>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Assigned Tables Summary */}
              {getWaiterAssignedTables(selectedWaiter.id).length > 0 && (
                <div className={`rounded-xl p-4 border-2 ${
                  selectedKitchen === 'kitchen1'
                    ? 'bg-orange-50 border-orange-200'
                    : 'bg-blue-50 border-blue-200'
                }`}>
                  <p className="text-sm text-gray-600 font-semibold mb-2">Assigned Tables ({getWaiterAssignedTables(selectedWaiter.id).length})</p>
                  <div className="flex flex-wrap gap-2">
                    {getWaiterAssignedTables(selectedWaiter.id).map((tableId) => {
                      const table = tables.find((t) => t.id === tableId);
                      return (
                        <span key={tableId} className={`px-3 py-1 rounded-lg text-sm font-bold ${
                          selectedKitchen === 'kitchen1'
                            ? 'bg-orange-600 text-white'
                            : 'bg-blue-600 text-white'
                        }`}>
                          Table {table?.number}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setShowWaiterModal(false)}
                className="flex-1 px-4 py-3 bg-gray-300 hover:bg-gray-400 text-gray-900 rounded-lg font-bold transition-all"
              >
                Close
              </button>
              <button
                onClick={async () => {
                  // Save all table assignments with kitchenId to API
                  console.log('[Save Assignment] Saving assignments for waiter:', selectedWaiter.id, 'Kitchen:', selectedKitchen);
                  
                  const tablesToAssign = getWaiterAssignedTables(selectedWaiter.id);
                  console.log('[Save Assignment] Tables:', tablesToAssign);
                  
                  // Send assignment to API with kitchenId
                  try {
                    const response = await fetch(API_ENDPOINTS.waiterAssignments, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        waiterId: selectedWaiter.id,
                        tableIds: tablesToAssign,
                        kitchenId: selectedKitchen,
                        status: 'active',
                      }),
                    });
                    
                    if (response.ok) {
                      console.log('[Save Assignment] ✅ Saved to API with kitchenId:', selectedKitchen);
                      
                      // Reload assignments from API to ensure consistency
                      const reloadResponse = await fetch(`${API_ENDPOINTS.base}/api/waiter-assignments?kitchenId=${selectedKitchen}`);
                      if (reloadResponse.ok) {
                        const reloadData = await reloadResponse.json();
                        const reloadedAssignments: Record<string, string[]> = {};
                        if (reloadData.data && Array.isArray(reloadData.data)) {
                          reloadData.data.forEach((assignment: any) => {
                            if (assignment.waiterId && assignment.tableIds) {
                              reloadedAssignments[assignment.waiterId] = assignment.tableIds;
                            }
                          });
                        }
                        setCurrentKitchenAssignments(reloadedAssignments);
                        console.log('[Save Assignment] ✅ Reloaded assignments from API');
                      }
                    } else {
                      console.error('[Save Assignment] ❌ API error:', response.status);
                    }
                  } catch (error) {
                    console.error('[Save Assignment] ❌ Error saving to API:', error);
                  }
                  
                  console.log('[Save Assignment] ✅ Saved', tablesToAssign.length, 'tables for', selectedWaiter.id, 'in', selectedKitchen);
                  
                  setShowWaiterModal(false);
                }}
                className={`flex-1 px-4 py-3 rounded-lg font-bold transition-all shadow-lg ${
                  selectedKitchen === 'kitchen1'
                    ? 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800'
                    : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800'
                } text-white`}
              >
                ✓ Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Call Select Modal - Choose Table for Waiter WITH Table Assignment */}
      {showCallSelectModal && selectedWaiterForCall && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-orange-600 to-orange-700 p-6 flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center font-bold text-orange-600 text-lg">
                  {selectedWaiterForCall.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">{selectedWaiterForCall.name}</h2>
                  <p className="text-orange-100 text-sm">Assign Tables & Send Calls</p>
                </div>
              </div>
              <button
                onClick={() => setShowCallSelectModal(false)}
                className="text-white hover:bg-orange-600 rounded-lg p-2 transition-all"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6">
              {/* Section 1: Assign Tables */}
              <div className="mb-8 pb-8 border-b-2 border-gray-200">
                <h3 className="text-lg font-bold text-gray-900 mb-4">📋 Assign Tables to This Waiter</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {tables.map((table) => {
                    const isAssignedToMe = getWaiterAssignedTables(selectedWaiterForCall.id).includes(table.id);
                    
                    // Check if table is assigned to ANOTHER waiter in THIS kitchen
                    const currentKitchenAssignments = getCurrentKitchenAssignments();
                    let assignedToOtherWaiter = null;
                    for (const [waiterId, assignedTables] of Object.entries(currentKitchenAssignments)) {
                      if (waiterId !== selectedWaiterForCall.id && (assignedTables as string[]).includes(table.id)) {
                        // Find waiter name
                        const otherWaiter = waiters.find(w => w.id === waiterId);
                        assignedToOtherWaiter = otherWaiter?.name || 'Another Waiter';
                        break;
                      }
                    }
                    
                    const isDisabled = !!assignedToOtherWaiter;
                    
                    return (
                      <button
                        key={table.id}
                        onClick={() => !isDisabled && handleAssignTable(table.id)}
                        disabled={isDisabled}
                        className={`p-4 rounded-xl font-bold text-lg transition-all border-2 ${
                          isDisabled
                            ? 'bg-gray-200 text-gray-400 border-gray-300 cursor-not-allowed opacity-60'
                            : isAssignedToMe
                            ? 'bg-orange-600 text-white border-orange-700 shadow-lg'
                            : 'bg-gray-100 text-gray-900 border-gray-300 hover:border-orange-400'
                        }`}
                      >
                        {isDisabled ? (
                          <div className="flex flex-col items-center">
                            <span className="text-sm">Table {table.number}</span>
                            <span className="text-xs mt-1">Assigned to {assignedToOtherWaiter}</span>
                          </div>
                        ) : (
                          <>{isAssignedToMe && '✓ '}Table {table.number}</>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Assigned Tables Summary */}
                {getWaiterAssignedTables(selectedWaiterForCall.id).length > 0 && (
                  <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-4 mt-4">
                    <p className="text-sm text-gray-600 font-semibold mb-2">
                      Assigned Tables ({getWaiterAssignedTables(selectedWaiterForCall.id).length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {getWaiterAssignedTables(selectedWaiterForCall.id).map((tableId) => {
                        const table = tables.find((t) => t.id === tableId);
                        return (
                          <span key={tableId} className="px-3 py-1 bg-orange-600 text-white rounded-lg text-sm font-bold">
                            Table {table?.number}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Send Call to Table */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">📞 Send Call to Table</h3>
                <p className="text-sm text-gray-600 mb-4">Select a table to send a call to this waiter:</p>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {tables && tables.length > 0 ? (
                    tables.map((table) => (
                      <button
                        key={table.id}
                        onClick={() => handleSendCallToWaiter(table.id)}
                        className="w-full p-4 text-left bg-gradient-to-r from-gray-50 to-gray-100 hover:from-red-50 hover:to-red-100 border-2 border-gray-200 hover:border-red-400 rounded-xl transition-all flex items-center justify-between group"
                      >
                        <div>
                          <p className="font-bold text-gray-900">Table {table.number}</p>
                          <p className="text-sm text-gray-600">Status: {table.status}</p>
                        </div>
                        <div className={`w-3 h-3 rounded-full ${table.status === 'available' ? 'bg-orange-500' : 'bg-orange-500'}`}></div>
                      </button>
                    ))
                  ) : (
                    <div className="p-6 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                      <p className="text-gray-600 font-semibold">No tables available</p>
                      <p className="text-sm text-gray-500 mt-1">Create tables first</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="bg-gray-50 p-6 border-t border-gray-200 sticky bottom-0 z-10 flex gap-3">
              <button
                onClick={() => setShowCallSelectModal(false)}
                className="flex-1 px-4 py-3 bg-gray-300 hover:bg-gray-400 text-gray-900 rounded-lg font-bold transition-all"
              >
                Close
              </button>
              <button
                onClick={() => {
                  // Highlight to confirm save
                  console.log('[SAVE] Assignments saved for', selectedWaiterForCall?.name);
                  setShowCallSelectModal(false);
                }}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white rounded-lg font-bold transition-all shadow-lg hover:shadow-xl"
              >
                ✓ Save Assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Table Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-3 lg:p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[95vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-orange-600 to-orange-700 px-4 lg:px-8 py-4 lg:py-6 flex items-center justify-between border-b-2 border-orange-500">
              <h2 className="text-xl lg:text-2xl font-bold text-white">Add Table</h2>
              <button
                onClick={() => {
                  setShowModal(false);
                  setFormData({ number: '' });
                  setFormErrors({});
                }}
                className="text-white hover:bg-orange-500 p-2 rounded-lg transition-all"
              >
                <svg className="w-5 lg:w-6 h-5 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-4 lg:p-8">
              {/* Form Fields */}
              <div className="space-y-4 lg:space-y-6 mb-6 lg:mb-8">
                {/* Table Number */}
                <div>
                  <label className="block text-sm font-bold text-gray-900 mb-2">Table Number</label>
                  <input
                    type="text"
                    value={formData.number}
                    onChange={(e) => setFormData({ ...formData, number: e.target.value })}
                    className={`w-full px-3 lg:px-4 py-2 lg:py-3 border-2 rounded-lg font-medium transition-all text-sm lg:text-base ${
                      formErrors.number
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-200 bg-white hover:border-gray-300 focus:border-orange-600'
                    } focus:outline-none`}
                    placeholder="e.g., 1, 2, 3..."
                  />
                  {formErrors.number && <p className="text-red-600 text-xs font-bold mt-1">{formErrors.number}</p>}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex gap-2 lg:gap-3 pt-4 lg:pt-6 border-t-2 border-gray-200">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setFormData({ number: '' });
                    setFormErrors({});
                  }}
                  className="flex-1 px-3 lg:px-4 py-2 lg:py-3 bg-gray-200 hover:bg-gray-300 text-gray-900 font-bold rounded-lg transition-all text-sm lg:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateTable}
                  className="flex-1 px-3 lg:px-4 py-2 lg:py-3 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white font-bold rounded-lg shadow-lg hover:shadow-xl transition-all text-sm lg:text-base"
                >
                  ✓ Add Table
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TablesPage;
