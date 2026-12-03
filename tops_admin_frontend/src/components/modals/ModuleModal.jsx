import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';

export default function ModuleModal({ isOpen, onClose, onSave, module = null, courseName = '', isLoading = false }) {
  const [moduleName, setModuleName] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (module) {
      setModuleName(module.module_name || '');
    } else {
      setModuleName('');
    }
    setError(null);
  }, [module, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!moduleName.trim()) {
      setError('Module name is required');
      return;
    }

    onSave({ module_name: moduleName.trim() });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={module ? `Edit Module: ${module.module_name}` : `Add Module ${courseName ? `to ${courseName}` : ''}`}
      size="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Module Topic / Title <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            value={moduleName}
            onChange={(e) => {
              setModuleName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Asynchronous JavaScript & Promises"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 bg-[#0d131f] text-white ${
              error
                ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800 mt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-800/60 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : module ? 'Update Module' : 'Add Module'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
