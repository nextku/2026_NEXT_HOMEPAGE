import { memberLabel } from "lib/memberLabel";
import { createClient } from "lib/supabase/client";

/**
 * 프로필 화면이 읽는 한 사람의 자료.
 *
 * 프로필 화면은 데모데이 작업 공간 밖(학회원 공간의 뼈대)에 있어서 그쪽 저장소를
 * 쓰지 않고 여기서 직접 읽는다. 읽는 것은 카드와 같다: 승인된 학회원끼리만 보는
 * 이름 · 기수 · 직책 · 학과 · 메일 · 사진(0030_member_card.sql).
 */
export type Member = {
  id: string;
  name: string;
  /** "14기 · 15기 대표" 처럼 한 줄로 부르는 말. */
  label: string | null;
  email: string | null;
  department: string | null;
  avatarUrl: string | null;
  team: { number: number; name: string; isLead: boolean } | null;
};

type Row = Record<string, unknown>;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** 없는 사람, 승인 전인 사람, 번호 모양이 아닌 것은 null. */
export async function loadMember(id: string): Promise<Member | null> {
  // 주소에서 온 값이다. 번호 모양이 아니면 묻지 않는다.
  if (!UUID.test(id)) return null;
  const supabase = createClient();

  /*
     카드용 함수가 아직 없는 DB(마이그레이션 적용 전)에서는 이름과 기수만 읽는
     예전 뷰로 물러난다. 화면은 메일과 학과 줄만 빠진 채로 열린다.
  */
  let row: Row | null = null;
  const cards = await supabase.rpc("member_cards");
  if (!cards.error) {
    row = ((cards.data ?? []) as Row[]).find((r) => r.id === id) ?? null;
  } else {
    const basic = await supabase
      .from("member_public")
      .select("id, name, generation, title, staff_generation")
      .eq("id", id)
      .maybeSingle();
    row = (basic.data as Row | null) ?? null;
  }
  if (!row) return null;

  // 데모데이 팀. 팀이 없는 사람이 대부분의 기수이므로 못 읽어도 그냥 비워 둔다.
  let team: Member["team"] = null;
  const seat = await supabase
    .from("demoday_team_roster")
    .select("team_id, is_lead")
    .eq("profile_id", id)
    .limit(1)
    .maybeSingle();
  const teamId = (seat.data as Row | null)?.team_id as string | undefined;
  if (teamId) {
    const found = await supabase.from("demoday_teams").select("number, name").eq("id", teamId).maybeSingle();
    const t = found.data as Row | null;
    if (t) {
      team = {
        number: t.number as number,
        name: text(t.name) ?? `팀 ${t.number}`,
        isLead: !!(seat.data as Row).is_lead,
      };
    }
  }

  return {
    id,
    name: text(row.name) ?? "이름 없음",
    label:
      memberLabel({
        generation: (row.generation as number | null) ?? null,
        title: text(row.title),
        staff_generation: (row.staff_generation as number | null) ?? null,
      }) || null,
    email: text(row.email),
    department: text(row.department),
    avatarUrl: text(row.avatar_url),
    team,
  };
}
