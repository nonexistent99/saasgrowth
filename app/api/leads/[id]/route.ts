import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";
import { checkAgencyAccess } from "@/lib/usage-guard";
import { moveLeadPipeline, VALID_STATUSES, type LeadStatus } from "@/services/pipeline-service";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Centralized access control
  const guard = await checkAgencyAccess(supabase, user.id, "MOVE_PIPELINE");
  if (!guard.allowed) {
    return NextResponse.json({ error: guard.error }, { status: guard.status });
  }

  const { agencyId } = guard;
  const body = await request.json();

  // If updating status, use the pipeline service for triggers
  if (body.status && VALID_STATUSES.includes(body.status as LeadStatus)) {
    const pipeResult = await moveLeadPipeline(
      supabase,
      agencyId,
      id,
      body.status as LeadStatus,
      body.deal_value
    );

    if (!pipeResult.success) {
      return NextResponse.json({ error: pipeResult.error }, { status: 400 });
    }

    // Also update any non-status fields
    const otherFields = { ...body };
    delete otherFields.status;
    delete otherFields.deal_value;

    if (Object.keys(otherFields).length > 0) {
      await supabase.from("leads").update(otherFields).eq("id", id);
    }
  } else {
    // Non-status update
    await supabase.from("leads").update(body).eq("id", id);
  }

  // Return updated lead
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

// Soft delete
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Soft delete: set deleted_at instead of hard delete
  const { error } = await supabase
    .from("leads")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", id);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
