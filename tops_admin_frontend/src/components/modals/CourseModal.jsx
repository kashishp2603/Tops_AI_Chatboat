import React, { useState, useEffect } from 'react';
import Modal from '../common/Modal';

export default function CourseModal({ isOpen, onClose, onSave, course = null, isLoading = false }) {
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    duration: '',
    price: '',
    is_active: true,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (course) {
      setFormData({
        name: course.name || '',
        category: course.category || '',
        duration: course.duration || '',
        price: course.price !== undefined ? String(course.price) : '',
        is_active: course.is_active ?? true,
      });
    } else {
      setFormData({
        name: '',
        category: '',
        duration: '',
        price: '',
        is_active: true,
      });
    }
    setErrors({});
  }, [course, isOpen]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Course title is required';
    if (!formData.category.trim()) newErrors.category = 'Category is required';
    if (!formData.duration.trim()) newErrors.duration = 'Duration is required (e.g. 6 Months)';
    if (!formData.price.toString().trim()) {
      newErrors.price = 'Course fee is required';
    } else if (isNaN(Number(formData.price)) || Number(formData.price) < 0) {
      newErrors.price = 'Enter a valid positive price';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSave(formData);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={course ? `Edit Course: ${course.name}` : 'Create New Course'}
      subtitle="Define curriculum details, pricing and active enrollment status."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Course Title <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="e.g. Full-Stack Web Development (MERN)"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 bg-[#0d131f] text-white ${
              errors.name
                ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name}</p>}
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
            Category <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            name="category"
            value={formData.category}
            onChange={handleChange}
            placeholder="e.g. Software Development, AI, Cloud"
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 bg-[#0d131f] text-white ${
              errors.category
                ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/20'
                : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
            }`}
          />
          {errors.category && <p className="mt-1 text-xs text-red-400">{errors.category}</p>}
        </div>

        {/* Duration & Fee Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Duration <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              name="duration"
              value={formData.duration}
              onChange={handleChange}
              placeholder="e.g. 6 Months"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 bg-[#0d131f] text-white ${
                errors.duration
                  ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
              }`}
            />
            {errors.duration && <p className="mt-1 text-xs text-red-400">{errors.duration}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Fee (INR ₹) <span className="text-red-400">*</span>
            </label>
            <input
              type="number"
              name="price"
              value={formData.price}
              onChange={handleChange}
              placeholder="e.g. 45000"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 bg-[#0d131f] text-white ${
                errors.price
                  ? 'border-red-500/80 focus:border-red-500 focus:ring-red-500/20'
                  : 'border-slate-800 focus:border-blue-500 focus:ring-blue-500/20'
              }`}
            />
            {errors.price && <p className="mt-1 text-xs text-red-400">{errors.price}</p>}
          </div>
        </div>

        {/* Active Toggle */}
        <div className="pt-2">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              name="is_active"
              checked={formData.is_active}
              onChange={handleChange}
              className="w-4 h-4 rounded text-blue-600 bg-[#0d131f] border-slate-700 focus:ring-blue-500 focus:ring-offset-slate-900"
            />
            <span className="text-xs font-semibold text-slate-300">
              Active for enrollment (available in public chatbot and registration)
            </span>
          </label>
        </div>

        {/* Action Buttons */}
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
            {isLoading ? 'Saving...' : course ? 'Update Course' : 'Create Course'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
