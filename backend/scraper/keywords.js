/**
 * Keyword categories for job filtering.
 * Jobs must match AT LEAST ONE keyword to be saved.
 * Each keyword maps to a category label stored as keyword_match.
 */

const KEYWORD_CATEGORIES = {
  'Amazon-Specific': [
    'Amazon Marketplace Manager',
    'Amazon Account Manager',
    'Amazon Brand Manager',
    'Amazon PPC Specialist',
    'Amazon Operations Manager',
    'FBA Manager',
    'Amazon Vendor Manager',
  ],
  'Marketplace General': [
    'Marketplace Specialist',
    'Marketplace Manager',
    'E-commerce Manager',
    'Ecommerce Operations',
    'Marketplace Operations',
    'Digital Marketplace',
  ],
  'Leadership Roles': [
    'Director of Ecommerce',
    'VP Ecommerce',
    'Head of Marketplace',
    'Director Amazon',
    'Ecommerce Director',
  ],
  'Related Roles': [
    'DTC Manager',
    'Shopify Manager',
    'Retail Media Manager',
    'Catalog Manager',
    'Listing Specialist',
    'Channel Manager',
  ],
};

/**
 * Flat list of all keywords for scraping queries
 */
const ALL_KEYWORDS = Object.values(KEYWORD_CATEGORIES).flat();

/**
 * Negative keywords to reject irrelevant results (e.g., Amazon warehouse jobs)
 */
const NEGATIVE_KEYWORDS = [
  'warehouse',
  'fulfillment associate',
  'delivery driver',
  'package handler',
  'sort associate',
  'picker',
  'packer',
  'forklift',
  'overnight shift',
  'amazon fresh',
  'whole foods',
  'amazon flex',
];

/**
 * Given a job title string, return the matching keyword label or null if no match.
 * Also rejects jobs that contain negative keywords.
 */
function matchKeyword(title = '', description = '') {
  const combined = `${title} ${description}`.toLowerCase();

  // Reject if negative keyword found
  for (const neg of NEGATIVE_KEYWORDS) {
    if (combined.includes(neg.toLowerCase())) {
      return null;
    }
  }

  // Check positive keyword match in title (strict) or combined (loose)
  for (const [category, keywords] of Object.entries(KEYWORD_CATEGORIES)) {
    for (const kw of keywords) {
      if (title.toLowerCase().includes(kw.toLowerCase())) {
        return `${category}: ${kw}`;
      }
    }
  }

  return null;
}

module.exports = { KEYWORD_CATEGORIES, ALL_KEYWORDS, NEGATIVE_KEYWORDS, matchKeyword };
