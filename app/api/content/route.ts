import { NextResponse } from "next/server";
import { getDb, publicDb } from "@/lib/store";
export async function GET() { return NextResponse.json(publicDb(getDb())); }
