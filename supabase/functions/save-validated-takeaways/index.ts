import { serve } from 'https://deno.land/std@0.208.0/http/server.ts'
import { handleCors, jsonResponse, errorResponse } from '../_shared/cors.ts'
import { authenticateUser, createServiceClient } from '../_shared/auth.ts'
import { addMemory } from '../_shared/mem0.ts'
import { TakeawayType } from '../_shared/prompts.ts'

interface Takeaway {
  id: string;
  content: string;
  type: TakeawayType;
  validated: boolean;
  user_added: boolean;
}

interface SaveValidatedTakeawaysRequest {
  entry_id: string;
  takeaways: Takeaway[];
}

serve(async (req) => {
  // Handle CORS preflight
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    // Authenticate user
    const authResult = await authenticateUser(req);
    if (authResult instanceof Response) return authResult;

    const { user } = authResult;
    console.log(`Save validated takeaways request from user: ${user.id}`);

    // Parse JSON body
    const body: SaveValidatedTakeawaysRequest = await req.json();
    const { entry_id, takeaways } = body;

    if (!entry_id) {
      return errorResponse('Entry ID is required', 400);
    }

    // Filter to only validated takeaways
    const validatedTakeaways = takeaways.filter(t => t.validated);
    console.log(`Processing ${validatedTakeaways.length} validated takeaways for entry ${entry_id}`);

    // Use service client for database operations
    const serviceClient = createServiceClient();

    // Verify entry exists and belongs to user
    const { data: entry, error: entryError } = await serviceClient
      .from('diary_entries')
      .select('id')
      .eq('id', entry_id)
      .eq('user_id', user.id)
      .single();

    if (entryError || !entry) {
      console.error('Entry not found or not owned by user:', entryError);
      return errorResponse('Entry not found', 404);
    }

    // Track results
    const results = {
      memories_saved: 0,
      commitments_saved: 0,
      errors: [] as string[],
    };

    // Process each validated takeaway
    for (const takeaway of validatedTakeaways) {
      try {
        // Save to Mem0
        const memoryResult = await addMemory(
          takeaway.content,
          user.id,
          {
            type: takeaway.type,
            entry_id,
            created_at: new Date().toISOString(),
          }
        );

        if (memoryResult.success) {
          results.memories_saved++;
        } else {
          console.error('Failed to save memory:', memoryResult.error);
          results.errors.push(`Memory save failed: ${takeaway.content.substring(0, 30)}...`);
        }

        // If it's a commitment, also save to commitments table
        if (takeaway.type === 'commitment') {
          const { error: commitmentError } = await serviceClient
            .from('commitments')
            .insert({
              user_id: user.id,
              content: takeaway.content,
              status: 'open',
              entry_id,
            });

          if (commitmentError) {
            console.error('Failed to save commitment:', commitmentError);
            results.errors.push(`Commitment save failed: ${takeaway.content.substring(0, 30)}...`);
          } else {
            results.commitments_saved++;
          }
        }
      } catch (error) {
        console.error('Error processing takeaway:', error);
        results.errors.push(`Processing failed: ${takeaway.content.substring(0, 30)}...`);
      }
    }

    console.log('Save validated takeaways results:', results);

    return jsonResponse({
      success: true,
      ...results,
    });
  } catch (error) {
    console.error('Save validated takeaways error:', error);
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    );
  }
});
