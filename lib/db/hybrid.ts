import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { query, queryOne, transaction } from './postgres';

let supabaseClient: any = null;
let useDirectDb = false;

function getSupabaseClient() {
  if (!supabaseClient) {
    supabaseClient = createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || '',
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
    );
  }
  return supabaseClient;
}

async function testSupabaseConnection(): Promise<boolean> {
  try {
    const client = getSupabaseClient();
    await client.from('profiles').select('id').limit(1).single();
    return true;
  } catch {
    return false;
  }
}

export async function getDb() {
  // Test Supabase connection if we haven't determined to use direct DB yet
  if (!useDirectDb) {
    const isConnected = await testSupabaseConnection();
    if (!isConnected) {
      console.warn('[v0] Supabase unavailable, switching to direct PostgreSQL');
      useDirectDb = true;
    }
  }

  // If Supabase is available, use it
  if (!useDirectDb) {
    return getSupabaseClient();
  }

  // Otherwise return a wrapper that uses direct PostgreSQL
  return {
    from: (table: string) => ({
      select: (columns = '*') => ({
        eq: (col: string, val: any) => ({
          single: async () => {
            const result = await queryOne(
              `SELECT ${columns} FROM ${table} WHERE ${col} = $1`,
              [val]
            );
            return { data: result, error: null };
          },
          limit: (n: number) => ({
            single: async () => {
              const result = await queryOne(
                `SELECT ${columns} FROM ${table} WHERE ${col} = $1 LIMIT ${n}`,
                [val]
              );
              return { data: result, error: null };
            },
            offset: (offset: number) => ({
              async: async () => {
                const results = await query(
                  `SELECT ${columns} FROM ${table} WHERE ${col} = $1 LIMIT ${n} OFFSET ${offset}`,
                  [val]
                );
                return { data: results, error: null };
              },
            }),
          }),
        }),
        limit: (n: number) => ({
          async: async () => {
            const results = await query(
              `SELECT ${columns} FROM ${table} LIMIT ${n}`,
            );
            return { data: results, error: null };
          },
        }),
        async: async () => {
          const results = await query(
            `SELECT ${columns} FROM ${table}`,
          );
          return { data: results, error: null };
        },
      }),
      insert: (data: any) => ({
        async: async () => {
          // TODO: Implement insert
          return { data: null, error: null };
        },
      }),
      update: (data: any) => ({
        eq: (col: string, val: any) => ({
          async: async () => {
            // TODO: Implement update
            return { data: null, error: null };
          },
        }),
      }),
    }),
  };
}

export async function hybrid(callback: (db: any) => Promise<any>) {
  const db = await getDb();
  return callback(db);
}

export { query, queryOne, transaction };
