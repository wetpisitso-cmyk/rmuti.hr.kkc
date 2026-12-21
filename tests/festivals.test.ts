import { expect, it } from "vitest";
import { bangkokDate, defaults, matches, parseSchedule, validate } from "../src/lib/festivals";
it("uses Bangkok midnight",()=>{
  expect(bangkokDate(new Date("2026-12-31T17:00:00Z"))).toBe("2027-01-01");
  expect(bangkokDate(new Date("2026-12-31T16:59:59Z"))).toBe("2026-12-31");
});
it("keeps Christmas, handles its last day, returns to normal and supports disabling all",()=>{
  const p=parseSchedule(undefined,"2026-12-02");
  expect(p.items).toHaveLength(24);
  expect(p.items.filter(t=>validate(t))).toHaveLength(0);
  expect(matches(p,"2026-12-01")[0].id).toBe("christmas");
  expect(matches(p,"2027-12-31")[0].id).toBe("christmas");
  expect(matches(p,"2027-01-01")).toHaveLength(0);
  expect(matches({...p,enabled:false},"2026-12-20")).toHaveLength(0);
});
it("a shorter date range wins, specific years override repeated dates",()=>{
  const items=defaults("2026").map(t=>({...t,enabled:t.id==="christmas"||t.id==="father"}));
  const p={items,revision:1,enabled:true};
  expect(matches(p,"2026-12-05")[0].id).toBe("father");
  const e=items.find(t=>t.id==="silk")!;
  expect(validate({...e,enabled:true})).toBeTruthy();
  Object.assign(e,{enabled:true,start:"2026-12-02",end:"2026-12-06"});
  expect(matches(p,"2026-12-05")[0].id).toBe("silk");
  expect(matches(p,"2027-12-05")[0].id).toBe("father");
  expect(validate({...e,end:"2026-11-30"})).toBeTruthy();
});
