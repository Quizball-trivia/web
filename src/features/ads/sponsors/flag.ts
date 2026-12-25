/** QuizBall Ads (sponsor serving and counting) is off everywhere unless NEXT_PUBLIC_ADS_ENABLED is exactly "1". */
export const adsEnabled = (): boolean => process.env.NEXT_PUBLIC_ADS_ENABLED === '1';
