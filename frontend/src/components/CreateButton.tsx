import React from 'react';
import { Loader2, Plus } from 'lucide-react';

interface CreateButtonProps {
  onClick: () => void;
  isCreating: boolean;
}

export const CreateButton: React.FC<CreateButtonProps> = ({ onClick, isCreating }) => {
  return (
    <button
      onClick={onClick}
      disabled={isCreating}
      className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    >
      {isCreating ? (
        <>
          <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
          Creating...
        </>
      ) : (
        <>
          <Plus className="-ml-1 mr-2 h-4 w-4" />
          Create New Store
        </>
      )}
    </button>
  );
};
