import React from 'react';
import { StoreStatus } from '../types';

interface StatusBadgeProps {
  status: StoreStatus;
}

const statusConfig: Record<StoreStatus, { color: string; label: string }> = {
  READY: { color: 'bg-green-100 text-green-800 border-green-200', label: 'Ready' },
  PROVISIONING: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Provisioning' },
  FAILED: { color: 'bg-red-100 text-red-800 border-red-200', label: 'Failed' },
  DELETING: { color: 'bg-gray-100 text-gray-800 border-gray-200', label: 'Deleting' },
  REQUESTED: { color: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Requested' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const config = statusConfig[status] || statusConfig.REQUESTED;
  
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
      {config.label}
    </span>
  );
};
