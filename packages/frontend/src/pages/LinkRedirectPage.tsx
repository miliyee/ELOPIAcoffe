import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { resolveShortLink } from '../services/urlObfuscationService';

/**
 * Link Redirect Page - Resolves short links and redirects to actual pages
 * Handles both /l/:linkId (table links) and /m/:shortCode (menu links)
 */
const LinkRedirectPage: React.FC = () => {
  const { linkId } = useParams<{ linkId: string }>();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const resolveAndRedirect = async () => {
      if (!linkId) {
        // No link ID - redirect to menu
        navigate('/browse-menu?source=qr&nolink=true', { replace: true });
        return;
      }

      try {
        console.log('[LINK-REDIRECT] 🔥 Resolving link:', linkId);
        
        // Resolve the short link to get the actual target
        const resolved = await resolveShortLink(linkId);
        
        // 🔥🔥🔥 AGGRESSIVE: ALWAYS redirect somewhere (never show error)
        if (!resolved) {
          console.log('[LINK-REDIRECT] ⚠️ Could not resolve, redirecting to menu anyway');
          navigate('/browse-menu?source=qr&unresolved=true', { replace: true });
          return;
        }

        console.log('[LINK-REDIRECT] ✅ Redirecting to:', resolved.targetPath);
        
        // Redirect to the resolved target path
        // Add source=menu param for menu links to enable timeout
        if (resolved.targetPath === '/browse-menu') {
          navigate(`${resolved.targetPath}?source=menu`, { replace: true });
        } else {
          navigate(resolved.targetPath, { replace: true });
        }
      } catch (err) {
        console.error('[LINK-REDIRECT] ❌ Error:', err);
        // 🔥 FALLBACK: Redirect to menu on error
        navigate('/browse-menu?source=qr&error=true', { replace: true });
      }
    };

    resolveAndRedirect();
  }, [linkId, navigate]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Link Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <p className="text-sm text-gray-500">Please scan the QR code again or request a new link.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
};

export default LinkRedirectPage;
