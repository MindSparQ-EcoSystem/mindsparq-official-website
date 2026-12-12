export const PLATFORM_IMAGES = {
  hero: '/src/assets/images/hero_mindsparq_stem_lab_1797075336119.jpg',
  abacus: '/src/assets/images/program_abacus_math_1797075338565.jpg',
  robotics: '/src/assets/images/program_ai_robotics_1797075336913.jpg',
  workshop: '/src/assets/images/program_school_workshop_1797075337601.jpg',
  campus: '/src/assets/images/campus_butwal_center_1797075339280.jpg',
} as const;

export function getProgramImage(imageKey: string): string {
  switch (imageKey) {
    case 'abacus':
      return PLATFORM_IMAGES.abacus;
    case 'robotics':
      return PLATFORM_IMAGES.robotics;
    case 'workshop':
      return PLATFORM_IMAGES.workshop;
    case 'campus':
      return PLATFORM_IMAGES.campus;
    default:
      return PLATFORM_IMAGES.hero;
  }
}
