import React, { useEffect, useState } from 'react';
import { LayoutGrid, ServerCrash, CheckCircle2, Loader2 } from 'lucide-react';
import { Store, StoreType } from './types';
import { getStores, createStore, deleteStore } from './api';
import { StoreCard } from './components/StoreCard';
import { CreateStoreModal } from './components/CreateStoreModal';

function App() {
  const [stores, setStores] = useState<Store[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Poll stores every 5 seconds
  useEffect(() => {
    const fetchStores = async () => {
      try {
        const data = await getStores();
        setStores(data);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch stores:', err);
        if (stores.length === 0) {
          setError('Failed to connect to backend. Is it running on port 3001?');
        }
      }
    };

    fetchStores();
    const interval = setInterval(fetchStores, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleCreateStore = async (type: StoreType) => {
    setIsCreating(true);
    setShowCreateModal(false);
    try {
      await createStore(type);
      const data = await getStores();
      setStores(data);
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to create store. Please try again.';
      alert(message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteStore = async (id: string) => {
    try {
      await deleteStore(id);
      setStores(prev =>
        prev.map(s => s.id === id ? { ...s, status: 'DELETING' } : s)
      );
      setTimeout(async () => {
        const data = await getStores();
        setStores(data);
      }, 2000);
    } catch (err: any) {
      const message = err?.response?.data?.error || 'Failed to delete store.';
      alert(message);
    }
  };

  const readyCount = stores.filter(s => s.status === 'READY').length;
  const provisioningCount = stores.filter(s => s.status === 'PROVISIONING' || s.status === 'REQUESTED').length;
  const failedCount = stores.filter(s => s.status === 'FAILED').length;

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <LayoutGrid className="h-6 w-6 text-indigo-600 mr-3" />
              <h1 className="text-xl font-bold text-gray-900 tracking-tight">Store Provisioning Platform</h1>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              disabled={isCreating}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isCreating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                '+ Create Store'
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-4">
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 border border-gray-100">
            <dt className="text-sm font-medium text-gray-500 truncate">Total Stores</dt>
            <dd className="mt-1 text-3xl font-semibold text-gray-900">{stores.length}</dd>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 border border-gray-100">
            <dt className="text-sm font-medium text-gray-500 truncate flex items-center">
              <CheckCircle2 className="h-4 w-4 text-green-500 mr-2" />
              Ready
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-green-600">{readyCount}</dd>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 border border-gray-100">
            <dt className="text-sm font-medium text-gray-500 truncate flex items-center">
              <Loader2 className="h-4 w-4 text-yellow-500 mr-2 animate-spin" />
              Provisioning
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-yellow-600">{provisioningCount}</dd>
          </div>
          <div className="bg-white overflow-hidden shadow rounded-lg px-4 py-5 sm:p-6 border border-gray-100">
            <dt className="text-sm font-medium text-gray-500 truncate flex items-center">
              <ServerCrash className="h-4 w-4 text-red-500 mr-2" />
              Failed
            </dt>
            <dd className="mt-1 text-3xl font-semibold text-red-600">{failedCount}</dd>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-md bg-red-50 p-4 border border-red-200">
            <div className="flex">
              <div className="flex-shrink-0">
                <ServerCrash className="h-5 w-5 text-red-400" />
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Connection Error</h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>{error}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Store Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((store) => (
            <StoreCard
              key={store.id}
              store={store}
              onDelete={handleDeleteStore}
            />
          ))}
        </div>

        {stores.length === 0 && !error && (
          <div className="text-center py-24">
            <LayoutGrid className="mx-auto h-12 w-12 text-gray-300" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No stores</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by creating a new store.</p>
            <div className="mt-6">
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
              >
                + Create Store
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Create Store Modal */}
      <CreateStoreModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateStore}
      />
    </div>
  );
}

export default App;
