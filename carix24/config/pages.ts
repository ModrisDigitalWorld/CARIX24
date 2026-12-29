// Static information pages. Long-term these move to the cms_pages table (editable from the admin panel).
// Legal pages below are plain-language drafts and MUST be reviewed by a lawyer before launch.
export interface InfoPage { title: string; description: string; sections: { h: string; p: string }[] }
export const PAGES: Record<string, InfoPage> = {
  about: { title: "About Us", description: "Carix24 is a managed marketplace for pre-owned cars in India.", sections: [
    { h: "Who we are", p: "Carix24 is a managed marketplace where individuals and authorized dealers list pre-owned cars and buyers discover, compare and buy them with our team's help." },
    { h: "How we are different", p: "Every listing is reviewed by our team before it is published. Buyers and sellers never exchange contact details; our staff coordinates every test drive and purchase." },
    { h: "Where we operate", p: "We currently serve Delhi NCR, Karnal, Chandigarh, Uttar Pradesh and Punjab." }] },
  contact: { title: "Contact Us", description: "Get in touch with the Carix24 support team.", sections: [
    { h: "Support", p: "Signed-in users can raise a support ticket from the Support page. Our team replies by email and, where needed, by phone." },
    { h: "Business enquiries", p: "Dealers who want to list inventory can register a dealership account and submit verification documents." }] },
  "how-it-works": { title: "How Carix24 Works", description: "How buying and selling a used car works on Carix24.", sections: [
    { h: "Buying", p: "Search and filter cars, shortlist favourites, book a test drive or submit a purchase request. Our team schedules the test drive and coordinates the deal with the seller." },
    { h: "Selling", p: "Tell us about your car, upload photos and documents, and submit it. We review it, and once approved it is published. We handle buyer interest on your behalf." },
    { h: "Privacy", p: "Buyer and seller contact details are never shown to each other." }] },
  faq: { title: "Frequently Asked Questions", description: "Answers to common questions about buying and selling used cars on Carix24.", sections: [
    { h: "Can I pay online on Carix24?", p: "Not at the moment. Payments and paperwork are coordinated by our team after you submit a purchase request." },
    { h: "Will the seller see my phone number?", p: "No. Carix24 staff communicate with the buyer and the seller separately." },
    { h: "How long does listing approval take?", p: "Each listing is reviewed manually. You will be notified when it is approved, rejected or needs corrections." },
    { h: "What documents do I need to sell?", p: "Typically the registration certificate, insurance details and an ID proof. The sell form lists everything required." },
    { h: "Is the EMI shown on cars exact?", p: "No. It is an indicative estimate. Your actual loan terms depend on the lender." }] },
  "privacy-policy": { title: "Privacy Policy", description: "How Carix24 collects and uses personal information.", sections: [
    { h: "Information we collect", p: "Account details, vehicle details, uploaded documents and photographs, and activity needed to run bookings and purchase requests." },
    { h: "How we use it", p: "To operate the marketplace, verify listings, coordinate deals and keep the platform secure. Contact details are not shared between buyers and sellers." },
    { h: "Storage and security", p: "Documents are stored in private storage and accessed only through short-lived links by authorised staff and the document owner." },
    { h: "Your choices", p: "You can request access to or deletion of your data by contacting support." }] },
  "terms-and-conditions": { title: "Terms and Conditions", description: "Terms for using the Carix24 marketplace.", sections: [
    { h: "Using the platform", p: "You must provide accurate information. Listings are published only after Carix24 approval and may be removed at our discretion." },
    { h: "Managed transactions", p: "Purchases are coordinated by Carix24 staff. Carix24 does not currently process online payments." },
    { h: "Accounts", p: "We may suspend accounts that provide false information or misuse the platform." }] },
  "refund-policy": { title: "Refund Policy", description: "Refund and cancellation terms on Carix24.", sections: [
    { h: "No online payments", p: "Carix24 does not currently collect payments online, so there is nothing to refund through the website." },
    { h: "Offline arrangements", p: "Any amount paid as part of a coordinated purchase is governed by the written terms agreed for that transaction." }] },
  "sell-car-guide": { title: "Sell Your Car: Guide", description: "A step-by-step guide to selling your used car on Carix24.", sections: [
    { h: "1. Prepare documents", p: "Keep your registration certificate, insurance papers and ID proof ready." },
    { h: "2. Take clear photos", p: "Photograph the front, rear, both sides, interior, dashboard, engine bay and tyres in daylight." },
    { h: "3. Set a realistic price", p: "Compare similar cars on Carix24 by year, kilometres and condition." },
    { h: "4. Submit for review", p: "Our team checks your details, documents and photos, then publishes the listing or asks for corrections." }] }
};
