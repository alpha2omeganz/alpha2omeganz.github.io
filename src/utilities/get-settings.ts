export interface ContactSettings {
  apiUrl: string;
  // Public. Its secret belongs to the API and must never be in this repository.
  recaptchaSiteKey: string;
}

const production: ContactSettings = {
  apiUrl: "https://api.alpha2omega.nz/contactus",
  recaptchaSiteKey: "6Lc0jhwqAAAAABLh_I3tv2wqjqCIZMAVHu5_NPTZ",
};

const productionHosts = ["alpha2omega.nz", "www.alpha2omega.nz"];

// Staging and production get the same build, so the site looks at its own address to tell which one it is.
// Staging has no API of its own yet, so nothing sent from there, or from your own computer, can reach the ministry.
export function getContactSettings(hostname: string): ContactSettings | null {
  return productionHosts.includes(hostname) ? production : null;
}
