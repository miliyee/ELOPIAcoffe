import { Router, Request, Response } from 'express';
import { MongoClient, ObjectId } from 'mongodb';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// MongoDB connection (from environment or default)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://elop:5qHxWBMUSLEgKMlO@cluster0.7zvs9.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';
const DB_NAME = process.env.MONGODB_DB_NAME || 'elopia';

let cachedClient: MongoClient | null = null;

async function connectToDatabase() {
  if (cachedClient) {
    return cachedClient;
  }

  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  cachedClient = client;
  return client;
}

// GET all menu items
router.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const items = await collection.find({}).toArray();

    // Convert MongoDB _id to id for frontend compatibility
    const formattedItems = items.map((item) => ({
      ...item,
      id: item._id?.toString() || item.id,
    }));

    // 🔥🔥🔥 AGGRESSIVE DEBUG: Log items with options
    const itemsWithOptions = formattedItems.filter((item: any) => item.options && item.options.trim && item.options.trim());
    console.log('🔥🔥🔥 [MENU-ITEMS GET] Total items:', formattedItems.length);
    console.log('🔥🔥🔥 [MENU-ITEMS GET] Items WITH options:', itemsWithOptions.length);
    if (itemsWithOptions.length > 0) {
      console.log('🔥🔥🔥 [MENU-ITEMS GET] Sample with options:', 
        itemsWithOptions.slice(0, 3).map((i: any) => ({ name: i.name, options: i.options }))
      );
    } else {
      // Log first 3 items to see structure
      console.log('🔥🔥🔥 [MENU-ITEMS GET] First 3 items structure:', 
        formattedItems.slice(0, 3).map((i: any) => ({ 
          name: i.name, 
          options: i.options, 
          fields: Object.keys(i)
        }))
      );
    }

    res.json({
      success: true,
      data: formattedItems,
      timestamp: new Date(),
    });
  })
);

// GET single menu item
router.get(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const item = await collection.findOne({ 
      $or: [{ _id: new ObjectId(id) }, { id: id }] 
    });

    if (!item) {
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      data: {
        ...item,
        id: item._id?.toString() || item.id,
      },
      timestamp: new Date(),
    });
  })
);

// POST create menu item
router.post(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const newItem = {
      ...req.body,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 🔥🔥🔥 AGGRESSIVE DEBUG: Log creation payload
    console.log('🔥🔥🔥 [MENU-ITEMS POST] Create request');
    console.log('🔥🔥🔥 [MENU-ITEMS POST] Request body:', JSON.stringify(req.body, null, 2));
    console.log('🔥🔥🔥 [MENU-ITEMS POST] Options field:', req.body.options);
    console.log('🔥🔥🔥 [MENU-ITEMS POST] New item:', JSON.stringify(newItem, null, 2));

    const result = await collection.insertOne(newItem);

    console.log('✅ [MENU-ITEMS POST] Item created with ID:', result.insertedId);
    console.log('🔥🔥🔥 [MENU-ITEMS POST] Inserted item options:', newItem.options);

    res.status(201).json({
      success: true,
      data: {
        ...newItem,
        _id: result.insertedId,
        id: result.insertedId.toString(),
      },
      timestamp: new Date(),
    });
  })
);

// PUT update menu item
router.put(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const updates = {
      ...req.body,
      updatedAt: new Date(),
    };

    // Remove _id from updates if it exists
    delete updates._id;

    // 🔥🔥🔥 AGGRESSIVE DEBUG: Log the update payload
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Update request for ID:', id);
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Request body:', JSON.stringify(req.body, null, 2));
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Updates object:', JSON.stringify(updates, null, 2));
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Options field in body:', req.body.options);
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Options field in updates:', updates.options);

    const result = await collection.findOneAndUpdate(
      { $or: [{ _id: new ObjectId(id) }, { id: id }] },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!result) {
      console.log('❌ [MENU-ITEMS PUT] Menu item not found:', id);
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    // 🔥🔥🔥 AGGRESSIVE DEBUG: Log what was saved to MongoDB
    console.log('✅ [MENU-ITEMS PUT] Update successful!');
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Result from MongoDB:', JSON.stringify(result, null, 2));
    console.log('🔥🔥🔥 [MENU-ITEMS PUT] Options in result:', result.options);

    res.json({
      success: true,
      data: {
        ...result,
        id: result._id?.toString() || result.id,
      },
      timestamp: new Date(),
    });
  })
);

// DELETE menu item
router.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const client = await connectToDatabase();
    const db = client.db(DB_NAME);
    const collection = db.collection('menuItems');

    const result = await collection.deleteOne({ 
      $or: [{ _id: new ObjectId(id) }, { id: id }] 
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Menu item not found',
        timestamp: new Date(),
      });
    }

    res.json({
      success: true,
      message: 'Menu item deleted successfully',
      timestamp: new Date(),
    });
  })
);

export default router;
