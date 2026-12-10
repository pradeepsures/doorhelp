import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { MdArrowBack } from "react-icons/md";
import { getCategoryById } from "../../Services/categoryService";
import { formatDateTime } from "../../utils/dateFormatter";
import { formatStatus } from "../../utils/stringFormatter";
import toast from "react-hot-toast";

const BASE_URL = import.meta.env.VITE_BASE_URL || "http://localhost:3000";

const CategoryView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const listPath = location.state?.from || "/home/category";
  const [category, setCategory] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategory();
  }, [id]);

  const fetchCategory = async () => {
    try {
      setLoading(true);
      const res = await getCategoryById(id);
      setCategory(res.data);
    } catch (error) {
      console.error("Error fetching category:", error);
      toast.error("Failed to load category details");
      navigate(listPath);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 w-full">
      <div className="w-full">
        {/* Back Button and Title */}
        <div className="flex items-center mb-6">
          <button
            onClick={() => navigate(listPath)}
            className="mr-4 p-2 bg-white rounded-full text-gray-600 hover:text-[#0D877F] shadow-sm hover:shadow transition border border-gray-100 focus:outline-none"
          >
            <MdArrowBack className="text-xl" />
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Category Details</h1>
        </div>

        {/* Card Container */}
        <div className="bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#0D877F]"></div>
              <p className="text-sm text-gray-500">Loading category details...</p>
            </div>
          ) : category ? (
            <div className="p-6 md:p-8 space-y-6">
              {/* Header Info */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-gray-100">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-1">{category.name}</h2>
                  {category._id && (
                    <p className="text-xs text-gray-400 font-medium mb-1">Category ID: {category._id}</p>
                  )}
                  {category.subcategoryCount !== undefined && (
                    <p className="text-sm font-semibold text-[#0D877F]">
                      Subcategories Count: {category.subcategoryCount}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-gray-600">
                    Sort Order: {category.sortOrder ?? 0}
                  </p>
                </div>
                {category.status !== undefined && category.status !== null && (
                  <div>
                    <span
                      className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        category.isComingSoon
                          ? "bg-amber-100 text-amber-800"
                          : category.status
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {formatStatus(category.isComingSoon ? "Coming Soon" : category.status ? "Active" : "Inactive")}
                    </span>
                  </div>
                )}
              </div>

              {/* Image Section */}
              {category.image && (
                <div>
                  <h3 className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-3">
                    Category Image
                  </h3>
                  <div className="border border-gray-200 rounded-lg overflow-hidden max-w-sm shadow-sm bg-gray-50">
                    <img
                      src={`${BASE_URL}${category.image}`}
                      alt={category.name}
                      className="w-full h-48 object-cover object-center"
                      onError={(e) => {
                        e.target.src = "https://via.placeholder.com/400x200?text=No+Image";
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Associated Subcategories */}
              {category.subcategories && category.subcategories.length > 0 && (
                <div className="pt-6 border-t border-gray-100">
                  <h3 className="text-xs uppercase tracking-wider text-gray-400 font-semibold mb-4">
                    Subcategories in this Category
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                    {category.subcategories.map((sub, idx) => {
                      const subImg = sub.image
                        ? `${BASE_URL}${sub.image}`
                        : "https://via.placeholder.com/150x150?text=No+Image";
                      return (
                        <div
                          key={sub._id || idx}
                          onClick={() => navigate(`/home/subcategory/view/${sub._id}`)}
                          className="bg-gray-50 rounded-xl p-3 border border-gray-150 flex flex-col items-center justify-center text-center hover:shadow-md hover:border-[#0D877F] transition-all cursor-pointer group"
                        >
                          <img
                            src={subImg}
                            alt={sub.name}
                            className="w-20 h-20 object-cover rounded-lg border border-gray-200 mb-2 group-hover:scale-105 transition-transform"
                            onError={(e) => {
                              e.target.src = "https://via.placeholder.com/150x150?text=No+Image";
                            }}
                          />
                          <span className="text-xs font-semibold text-gray-700 group-hover:text-[#0D877F] transition-colors line-clamp-2">
                            {sub.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Metadata Footer */}
              <div className="flex flex-col sm:flex-row justify-between text-xs text-gray-400 pt-6 border-t border-gray-50 gap-2">
                {category.createdAt && <span>Created: {formatDateTime(category.createdAt)}</span>}
                {category.updatedAt && <span>Last Updated: {formatDateTime(category.updatedAt)}</span>}
              </div>
            </div>
          ) : (
            <div className="p-8 text-center">
              <p className="text-red-500 font-medium">Category not found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CategoryView;
