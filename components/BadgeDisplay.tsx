import { getBadgeColor } from '@/lib/utils';

interface BadgeDisplayProps {
  badge: 'bronze' | 'silver' | 'gold';
  points: number;
  size?: 'small' | 'medium' | 'large';
}

export default function BadgeDisplay({ badge, points, size = 'medium' }: BadgeDisplayProps) {
  const sizeClasses = {
    small: 'w-16 h-16',
    medium: 'w-24 h-24',
    large: 'w-32 h-32',
  };

  const textSizeClasses = {
    small: 'text-xs',
    medium: 'text-sm',
    large: 'text-base',
  };

  const badgeNames = {
    bronze: 'Bronze Contributor',
    silver: 'Silver Contributor',
    gold: 'Gold Contributor',
  };

  const badgeDescriptions = {
    bronze: '0-9 points',
    silver: '10-24 points',
    gold: '25+ points',
  };

  return (
    <div className="flex flex-col items-center">
      <div
        className={`${sizeClasses[size]} rounded-full border-4 ${getBadgeColor(badge)} flex items-center justify-center bg-white`}
      >
        <div className="text-center">
          <div className={`font-bold ${textSizeClasses[size]}`}>{badge.toUpperCase()}</div>
          <div className={`${textSizeClasses[size]} opacity-75`}>{points} pts</div>
        </div>
      </div>
      <div className="mt-2 text-center">
        <div className={`font-semibold ${getBadgeColor(badge).split(' ')[0]}`}>
          {badgeNames[badge]}
        </div>
        <div className="text-xs text-gray-500">{badgeDescriptions[badge]}</div>
      </div>
    </div>
  );
}

