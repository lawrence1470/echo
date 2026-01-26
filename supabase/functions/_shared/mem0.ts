/**
 * Mem0 REST API Client
 * Handles memory storage and semantic search for the accountability system
 */

const MEM0_API = 'https://api.mem0.ai/v1';

function getMem0ApiKey(): string {
  const apiKey = Deno.env.get('MEM0_API_KEY');
  if (!apiKey) {
    throw new Error('MEM0_API_KEY not configured');
  }
  return apiKey;
}

/**
 * Memory metadata for categorization
 */
export interface MemoryMetadata {
  type?: 'feeling' | 'person' | 'commitment' | 'event' | 'insight';
  entry_id?: string;
  created_at?: string;
  [key: string]: string | undefined;
}

/**
 * Memory object returned from Mem0
 */
export interface Memory {
  id: string;
  memory: string;
  user_id: string;
  metadata?: MemoryMetadata;
  created_at?: string;
  updated_at?: string;
}

/**
 * Search result from Mem0
 */
export interface SearchResult {
  id: string;
  memory: string;
  score: number;
  metadata?: MemoryMetadata;
}

/**
 * Add a memory for a user
 */
export async function addMemory(
  content: string,
  userId: string,
  metadata?: MemoryMetadata
): Promise<{ success: true; data: Memory[] } | { success: false; error: string }> {
  try {
    const response = await fetch(`${MEM0_API}/memories/`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${getMem0ApiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content }],
        user_id: userId,
        metadata,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Mem0 add memory error:', errorData);
      return { success: false, error: 'Failed to add memory' };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Mem0 add memory request error:', error);
    return { success: false, error: 'Failed to add memory' };
  }
}

/**
 * Search memories for a user by semantic similarity
 */
export async function searchMemories(
  query: string,
  userId: string,
  limit = 5
): Promise<{ success: true; data: SearchResult[] } | { success: false; error: string }> {
  try {
    const response = await fetch(`${MEM0_API}/memories/search/`, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${getMem0ApiKey()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        user_id: userId,
        limit,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Mem0 search error:', errorData);
      return { success: false, error: 'Failed to search memories' };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Mem0 search request error:', error);
    return { success: false, error: 'Failed to search memories' };
  }
}

/**
 * Get all memories for a user
 */
export async function getAllMemories(
  userId: string
): Promise<{ success: true; data: Memory[] } | { success: false; error: string }> {
  try {
    const response = await fetch(`${MEM0_API}/memories/?user_id=${userId}`, {
      headers: {
        'Authorization': `Token ${getMem0ApiKey()}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Mem0 get all memories error:', errorData);
      return { success: false, error: 'Failed to get memories' };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    console.error('Mem0 get all memories request error:', error);
    return { success: false, error: 'Failed to get memories' };
  }
}

/**
 * Delete a specific memory
 */
export async function deleteMemory(
  memoryId: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const response = await fetch(`${MEM0_API}/memories/${memoryId}/`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Token ${getMem0ApiKey()}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Mem0 delete memory error:', errorData);
      return { success: false, error: 'Failed to delete memory' };
    }

    return { success: true };
  } catch (error) {
    console.error('Mem0 delete memory request error:', error);
    return { success: false, error: 'Failed to delete memory' };
  }
}

/**
 * Delete all memories for a user
 */
export async function deleteAllMemories(
  userId: string
): Promise<{ success: true } | { success: false; error: string }> {
  try {
    const response = await fetch(`${MEM0_API}/memories/?user_id=${userId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Token ${getMem0ApiKey()}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error('Mem0 delete all memories error:', errorData);
      return { success: false, error: 'Failed to delete all memories' };
    }

    return { success: true };
  } catch (error) {
    console.error('Mem0 delete all memories request error:', error);
    return { success: false, error: 'Failed to delete all memories' };
  }
}
