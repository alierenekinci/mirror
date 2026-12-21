import { describe, expect, it } from "vitest";
import { classifyFile } from "./parser";
import { parseFollowHtml as parseHtml, parseFollowJson as parseJson } from "./follow";
import { parseExportDate } from "./dates";
import { analyze } from "./analysis";

const followersHtml = `<html><body><main><div class="_a706">
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><div class="_a6-p"><div><div><a target="_blank" href="https://www.instagram.com/ali.veli">ali.veli</a></div><div>Jan 05, 2024 10:21 am</div></div></div></div>
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><div class="_a6-p"><div><div><a target="_blank" href="https://www.instagram.com/ayse_k">ayse_k</a></div><div>Dec 21, 2023 9:05 pm</div></div></div></div>
</div></main></body></html>`;

const followingHtml = `<html><body><main><div class="_a706">
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2 class="_3-95 _2pim _a6-h _a6-i">ali.veli</h2><div class="_3-95 _a6-p"><div><div><a target="_blank" href="https://www.instagram.com/_u/ali.veli">https://www.instagram.com/_u/ali.veli</a></div><div>Oca 02, 2024 3:00 ös</div></div></div></div>
<div class="pam _3-95 _2ph- _a6-g uiBoxWhite noborder"><h2 class="_3-95 _2pim _a6-h _a6-i">mehmet</h2><div class="_3-95 _a6-p"><div><div><a target="_blank" href="https://www.instagram.com/_u/mehmet">https://www.instagram.com/_u/mehmet</a></div><div>Feb 10, 2024 8:00 am</div></div></div></div>
</div></main></body></html>`;

describe("classifyFile", () => {
  it("dosyaları tanır", () => {
    expect(classifyFile("connections/followers_and_following/followers_1.html")).toBe("followers");
    expect(classifyFile("x/followers_12.json")).toBe("followers");
    expect(classifyFile("following.html")).toBe("following");
    expect(classifyFile("following_hashtags.html")).toBeUndefined();
    expect(classifyFile("pending_follow_requests.json")).toBe("pending");
  });
});

describe("parseHtml", () => {
  it("eski şablon: takipçiler", () => {
    const r = parseHtml(followersHtml);
    expect(r.map((a) => a.username)).toEqual(["ali.veli", "ayse_k"]);
    expect(r[0].dateText).toBe("Jan 05, 2024 10:21 am");
    expect(new Date(r[1].timestamp!).getHours()).toBe(21);
  });
  it("yeni şablon: takip edilenler (_u bağlantısı, h2 başlık)", () => {
    const r = parseHtml(followingHtml);
    expect(r.map((a) => a.username)).toEqual(["ali.veli", "mehmet"]);
    expect(new Date(r[0].timestamp!).getHours()).toBe(15);
  });
});

describe("parseJson", () => {
  it("followers ve following JSON biçimleri", () => {
    const followers = parseJson(
      JSON.stringify([{ title: "", string_list_data: [{ href: "https://www.instagram.com/ali.veli", value: "ali.veli", timestamp: 1704450060 }] }]),
    );
    const following = parseJson(
      JSON.stringify({
        relationships_following: [
          { title: "mehmet", string_list_data: [{ href: "https://www.instagram.com/_u/mehmet", timestamp: 1707552000 }] },
        ],
      }),
    );
    expect(followers[0]).toMatchObject({ username: "ali.veli", timestamp: 1704450060000 });
    expect(following[0].username).toBe("mehmet");
    const a = analyze({ followers, following });
    expect(a.notFollowingBack.map((x) => x.username)).toEqual(["mehmet"]);
    expect(a.fans.map((x) => x.username)).toEqual(["ali.veli"]);
  });
});

describe("parseExportDate", () => {
  it("Türkçe ve İngilizce", () => {
    expect(new Date(parseExportDate("Ara 21, 2024 2:18 öö")!).getMonth()).toBe(11);
    expect(new Date(parseExportDate("21 Ağu 2024 14:18")!).getMonth()).toBe(7);
    expect(new Date(parseExportDate("Mar 3, 2024, 12:05 AM")!).getHours()).toBe(0);
  });
});

describe("tablolu şablon ve Threads", () => {
  it("blocked_profiles / pending_follow_requests tablosunu okur", () => {
    const row = (name: string, user: string, date: string) =>
      `<div class="pam"><div class="_a6-p"><div class="pam"><div class="_a6-p"><table><tr><td class="_a6_q">Ad</td><td class="_a6_r">${name}</td></tr><tr><td class="_a6_q">Kullanıcı adı</td><td class="_a6_r">${user}</td></tr></table></div></div></div><div class="_a6-o">${date}</div></div>`;
    const html = `<html><body><main class="_a706">${row("Deniz Örnek", "deniz.ornek", "Eyl 21, 2026 12:27 pm")}${row("x", "kaan_99", "Ara 20, 2026 3:15 pm")}</main></body></html>`;
    const r = parseHtml(html);
    expect(r.map((a) => a.username)).toEqual(["deniz.ornek", "kaan_99"]);
    expect(r[0].name).toBe("Deniz Örnek");
    expect(new Date(r[0].timestamp!).getMonth()).toBe(8);
  });
  it("Threads klasörünü ve gelen istekleri doğru sınıflar", () => {
    expect(classifyFile("your_instagram_activity/threads/followers.html")).toBeUndefined();
    expect(classifyFile("connections/followers_and_following/follow_requests_you've_received.html")).toBe("receivedRequests");
  });
});
