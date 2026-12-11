import { Gender } from '../types/models';

export const MAX_PROFILES_PER_USER = 5;

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function getDefaultMeasurementsForGender(gender: Gender) {
  switch (gender) {
    case 'Male':
      return {
        heightCm: 175,
        chestCm: 98,
        waistCm: 82,
        hipsCm: 96,
        shouldersCm: 46,
      };
    case 'Female':
      return {
        heightCm: 164,
        chestCm: 88,
        waistCm: 70,
        hipsCm: 94,
        shouldersCm: 39,
      };
    default:
      return {
        heightCm: 170,
        chestCm: 92,
        waistCm: 76,
        hipsCm: 95,
        shouldersCm: 42,
      };
  }
}
