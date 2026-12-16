// How many past-work photos a proposal must include. The vendor picks the
// number per gig (1 to MAX); gigs made before the setting existed use the
// default. Fewer than that number is rejected. Mirrors velte-backend's
// gigs.controller.js.
export const DEFAULT_PORTFOLIO_IMAGES = 5;
export const MAX_PORTFOLIO_IMAGES = 10;
