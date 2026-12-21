/* =========================================================
   THE LODGERS: people on the server.
   Add one { } block per player. Only "name" is required.

   name     Exact Minecraft username (used for the skin).
   role     "Owner", "Moderator", "Creator" or "Member".
   bio      One short sentence. Optional.
   socials  Just the handle, not the full link. Leave out what they don't have.
            twitch:    twitch.tv/HANDLE
            youtube:   youtube.com/@HANDLE
            tiktok:    tiktok.com/@HANDLE
            kick:      kick.com/HANDLE
            x:         x.com/HANDLE
            instagram: instagram.com/HANDLE
            kofi:      ko-fi.com/HANDLE (tips)

   Anyone with twitch or kick shows up on the Live page automatically.

   Example:
   { name: "Steve", role: "Creator", bio: "Builds castles, mostly on stream.",
     socials: { twitch: "steve", youtube: "stevebuilds", tiktok: "steve.mc" } },
   ========================================================= */
window.LODGE_MEMBERS = [
  { name: "m3xytv", role: "Owner", bio: "Runs the Lodge and keeps the fire going.",
    socials: { twitch: "mexytv_", tiktok: "m3xytv", kofi: "m3xytv" } },
  { name: "Nxghtlyy", role: "Creator",
    socials: { twitch: "allnightdom", youtube: "AllNightDom", tiktok: "allnightdom" } },
  { name: "Odiebee", role: "Creator",
    socials: { twitch: "odiebeegaming", youtube: "odiebeegaming", tiktok: "odiebeegaming" } },
  { name: "donnieboi4", role: "Creator",
    socials: { twitch: "donnieboi4", tiktok: "donnieboi4ttv" } },
  { name: "edg200", role: "Creator",
    socials: { twitch: "edg200" } },
  { name: "CozyViolence", role: "Creator",
    socials: { twitch: "cozyviolence", tiktok: "cozyviolence" } },
  { name: "Virtual_Paladin", role: "Creator",
    socials: { twitch: "virtual_paladin1105", youtube: "virtualpaladin3507" } },
  { name: "CheekyMonkeyXD", role: "Member" },
  { name: "ImNotNotAutistic", role: "Member" },
  { name: "chainmailarmor_0", role: "Member" },
];

window.LODGE_SOCIALS = {
  twitch:    { label: "Twitch",    url: (h) => `https://www.twitch.tv/${h}` },
  youtube:   { label: "YouTube",   url: (h) => `https://www.youtube.com/@${h}` },
  tiktok:    { label: "TikTok",    url: (h) => `https://www.tiktok.com/@${h}` },
  kick:      { label: "Kick",      url: (h) => `https://kick.com/${h}` },
  x:         { label: "X",         url: (h) => `https://x.com/${h}` },
  instagram: { label: "Instagram", url: (h) => `https://www.instagram.com/${h}` },
  kofi:      { label: "Ko-fi",     url: (h) => `https://ko-fi.com/${h}` },
};