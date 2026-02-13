import React from 'react';
import { ShoppingBag, X } from 'lucide-react';
import { StoreType } from '../types';

interface CreateStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (type: StoreType) => void;
}

export const CreateStoreModal: React.FC<CreateStoreModalProps> = ({ isOpen, onClose, onCreate }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4">
        {/* Backdrop */}
        <div className="fixed inset-0 bg-black/40 transition-opacity" onClick={onClose} />

        {/* Modal */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-md w-full p-6 z-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Create New Store</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          <p className="text-sm text-gray-500 mb-6">
            Select the ecommerce engine for your new store. Each store gets its own isolated namespace with dedicated database and ingress.
          </p>

          <div className="space-y-3">
            {/* WooCommerce Option */}
            <button
              onClick={() => onCreate('woocommerce')}
              className="w-full flex items-center p-4 border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-all group text-left"
            >
              <div className="flex-shrink-0 h-12 w-12 bg-purple-100 rounded-lg flex items-center justify-center mr-4">
                <ShoppingBag className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <div className="font-medium text-gray-900 group-hover:text-purple-700">WooCommerce</div>
                <div className="text-sm text-gray-500">WordPress + WooCommerce plugin. Full-featured ecommerce with admin panel.</div>
              </div>
            </button>

            {/* MedusaJS Option (Stubbed) */}
            <button
              disabled
              className="w-full flex items-center p-4 border-2 border-gray-200 rounded-lg opacity-50 cursor-not-allowed text-left relative"
            >
              <div className="flex-shrink-0 h-12 w-12 bg-blue-100 rounded-lg flex items-center justify-center mr-4">
                <ShoppingBag className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <div className="font-medium text-gray-900">MedusaJS</div>
                <div className="text-sm text-gray-500">Headless commerce engine with API-first architecture.</div>
              </div>
              <span className="absolute top-2 right-2 text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">
                Coming Soon
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
