import React, { useState } from 'react';
import { ExternalLink, Trash2, Clock, Globe, ChevronDown, ChevronUp, ShoppingCart, KeyRound } from 'lucide-react';
import { Store } from '../types';
import { StatusBadge } from './StatusBadge';
import { DeleteConfirmationModal } from './DeleteConfirmationModal';

interface StoreCardProps {
  store: Store;
  onDelete: (id: string) => void;
}

export const StoreCard: React.FC<StoreCardProps> = ({ store, onDelete }) => {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showEvents, setShowEvents] = useState(false);

  const formattedDate = new Date(store.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const isProvisioning = store.status === 'PROVISIONING' || store.status === 'REQUESTED';
  const isDeleting = store.status === 'DELETING';
  const canDelete = !isProvisioning && !isDeleting;
  const isReady = store.status === 'READY';

  const storeTypeLabel = store.type === 'woocommerce' ? 'WooCommerce' : 'MedusaJS';
  const storeTypeColor = store.type === 'woocommerce' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700';

  return (
    <>
      <div className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow duration-200 border border-gray-100 group">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                <span className="h-10 w-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 font-semibold text-sm">
                  {store.id.slice(-2).toUpperCase()}
                </span>
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-sm font-medium text-gray-900 tracking-tight">{store.id}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${storeTypeColor}`}>
                    {storeTypeLabel}
                  </span>
                </div>
                {isReady ? (
                  <a
                    href={`http://${store.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link flex items-center text-sm text-gray-500 hover:text-indigo-600 transition-colors mt-0.5"
                  >
                    <Globe className="h-3.5 w-3.5 mr-1" />
                    {store.domain}
                    <ExternalLink className="h-3 w-3 ml-1 opacity-0 group-hover/link:opacity-100 transition-opacity" />
                  </a>
                ) : (
                  <span className="flex items-center text-sm text-gray-400 mt-0.5">
                    <Globe className="h-3.5 w-3.5 mr-1" />
                    {store.domain}
                  </span>
                )}
              </div>
            </div>
            <StatusBadge status={store.status} />
          </div>

          {/* Quick links for ready stores */}
          {isReady && (
            <>
            <div className="mt-3 flex space-x-3 text-xs">
              <a
                href={`http://${store.domain}/shop`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                <ShoppingCart className="h-3 w-3 mr-1" />
                Shop
              </a>
              <a
                href={`http://${store.domain}/wp-admin`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center text-gray-500 hover:text-gray-700 transition-colors"
              >
                Admin Panel
              </a>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs bg-gray-50 rounded-md px-3 py-2 border border-gray-100">
              <KeyRound className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
              <span className="text-gray-500">
                Admin: <span className="font-medium text-gray-700">admin</span> / <span className="font-medium text-gray-700">admin123</span>
              </span>
            </div>
            </>
          )}

          <div className="mt-4 border-t border-gray-100 pt-4">
            <div className="flex justify-between items-center text-xs text-gray-500">
              <div className="flex items-center" title="Created At">
                <Clock className="h-3.5 w-3.5 mr-1" />
                {formattedDate}
              </div>

              {store.error && (
                <div className="text-red-500 font-medium max-w-[150px] truncate" title={store.error}>
                  Error: {store.error}
                </div>
              )}
            </div>
          </div>

          {/* Events / Activity Log */}
          {store.events && store.events.length > 0 && (
            <div className="mt-3">
              <button
                onClick={() => setShowEvents(!showEvents)}
                className="flex items-center text-xs text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showEvents ? <ChevronUp className="h-3 w-3 mr-1" /> : <ChevronDown className="h-3 w-3 mr-1" />}
                Activity ({store.events.length})
              </button>
              {showEvents && (
                <div className="mt-2 space-y-1 max-h-32 overflow-y-auto">
                  {store.events.map((event, i) => (
                    <div key={i} className="text-xs text-gray-500 flex">
                      <span className="text-gray-400 mr-2 flex-shrink-0">
                        {new Date(event.timestamp).toLocaleTimeString()}
                      </span>
                      <span>{event.message}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setIsDeleteModalOpen(true)}
              disabled={!canDelete}
              className={`flex items-center text-sm font-medium px-3 py-1.5 rounded-md transition-colors ${
                canDelete
                  ? 'text-red-600 hover:bg-red-50'
                  : 'text-gray-300 cursor-not-allowed'
              }`}
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              Delete
            </button>
          </div>
        </div>
      </div>

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={() => {
          onDelete(store.id);
          setIsDeleteModalOpen(false);
        }}
        storeDomain={store.domain}
      />
    </>
  );
};
