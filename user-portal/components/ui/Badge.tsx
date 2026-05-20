import { cn, getStatusColor, formatStatus } from '@/lib/utils';

interface BadgeProps {
  status: string;
  className?: string;
}

export default function Badge({ status, className }: BadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold',
      getStatusColor(status),
      className
    )}>
      {formatStatus(status)}
    </span>
  );
}