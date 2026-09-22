// Mock database for development without PostgreSQL
// This provides a simple in-memory store for testing the API
// NOTE: No fake users are stored - users must be created via the application

interface MockData {
  users: any[];
  restaurants: any[];
  tables: any[];
  orders: any[];
  [key: string]: any[];
}

const mockData: MockData = {
  users: [],
  restaurants: [],
  tables: [],
  orders: [],
  notifications: [],
  payments: [],
  audit_logs: [],
};

export const mockQuery = async (sql: string, params?: any[]) => {
  // Parse simple SQL queries for demo purposes
  console.log('Mock Query:', sql, params);

  return {
    rows: [],
    rowCount: 0,
  };
};

export default mockData;
