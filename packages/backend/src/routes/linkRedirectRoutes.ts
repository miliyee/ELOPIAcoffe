import { Router, Request, Response } from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import LinkRedirect from '../models/LinkRedirect';
import ShortLink from '../models/ShortLink';

const router = Router();

// 🔥 CREATE LINK REDIRECT (for QR codes)
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const { linkId, targetUrl, type, tableId, tableNumber } = req.body;

    console.log('[LINK-REDIRECT] Creating redirect:', { linkId, targetUrl, type });

    const linkRedirect = new LinkRedirect({
      linkId,
      targetUrl,
      type,
      tableId,
      tableNumber,
      createdAt: new Date(),
    });

    await linkRedirect.save();

    res.status(201).json({
      success: true,
      message: 'Link redirect created',
      data: linkRedirect,
    });
  })
);

// 🔥 GET LINK REDIRECT BY ID (resolve QR code)
router.get(
  '/:linkId',
  asyncHandler(async (req: Request, res: Response) => {
    const { linkId } = req.params;

    console.log('[LINK-REDIRECT] Resolving link:', linkId);

    const linkRedirect = await LinkRedirect.findOne({ linkId });

    if (!linkRedirect) {
      return res.status(404).json({
        success: false,
        message: 'Link not found or expired',
      });
    }

    res.json({
      success: true,
      data: linkRedirect,
    });
  })
);

// 🔥 CREATE SHORT LINK
router.post(
  '/short-links',
  asyncHandler(async (req: Request, res: Response) => {
    const { shortCode, originalUrl, type, tableId, expiresAt } = req.body;

    console.log('[SHORT-LINK] Creating:', { shortCode, originalUrl, type });

    const shortLink = new ShortLink({
      shortCode,
      originalUrl,
      type,
      tableId,
      expiresAt: expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000),
      createdAt: new Date(),
    });

    await shortLink.save();

    res.status(201).json({
      success: true,
      message: 'Short link created',
      data: shortLink,
    });
  })
);

// 🔥 GET SHORT LINK BY CODE
router.get(
  '/short-links/:shortCode',
  asyncHandler(async (req: Request, res: Response) => {
    const { shortCode } = req.params;

    console.log('[SHORT-LINK] Resolving:', shortCode);

    const shortLink = await ShortLink.findOne({ shortCode });

    if (!shortLink) {
      return res.status(404).json({
        success: false,
        message: 'Short link not found or expired',
      });
    }

    // Check expiry
    if (new Date() > shortLink.expiresAt) {
      return res.status(410).json({
        success: false,
        message: 'Link expired',
      });
    }

    res.json({
      success: true,
      data: shortLink,
    });
  })
);

export default router;
