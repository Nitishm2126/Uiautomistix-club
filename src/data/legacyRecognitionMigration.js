/**
 * Exact canonical Global Recognition content originally defined on the About page.
 * Preserved as:
 * 1) A safe fallback before Supabase SQL migration runs (`PGRST205` / unseeded table).
 * 2) Source records for 1-click idempotent import & Storage migration from Admin Console.
 */

export const LEGACY_RECOGNITION_POSTER_PATH = '/assets/events/global-stage-champions.jpg'

export const DEFAULT_RECOGNITION_SETTINGS = {
  singleton_key: 'default',
  eyebrow: 'Global Recognition',
  heading: '5th Consecutive Year on the Global Stage!',
  description:
    'Our Student Developer Champions continue to shine on the global stage through the UiPath Community, showcasing excellence in automation, innovation, and technology for the fifth consecutive year.',
  poster_url: LEGACY_RECOGNITION_POSTER_PATH,
  is_published: true,
}

export const LEGACY_RECOGNITION_ENTRIES = [
  {
    academic_year: '2022 – 2023',
    student_name: 'Shanthini .D',
    display_order: 1,
    is_current: false,
    is_active: true,
  },
  {
    academic_year: '2023 – 2024',
    student_name: 'Hemanth .M',
    display_order: 2,
    is_current: false,
    is_active: true,
  },
  {
    academic_year: '2024 – 2025',
    student_name: 'Aishvarya .R',
    display_order: 3,
    is_current: false,
    is_active: true,
  },
  {
    academic_year: '2025 – 2026',
    student_name: 'Balamurugan .S',
    display_order: 4,
    is_current: false,
    is_active: true,
  },
  {
    academic_year: '2026 – 2027',
    student_name: 'Prithyanka SJ',
    display_order: 5,
    is_current: true,
    is_active: true,
  },
]
