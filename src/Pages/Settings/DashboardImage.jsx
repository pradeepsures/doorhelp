import { useEffect, useRef, useState } from "react";
import { FiEdit, FiMoreVertical, FiTrash2 } from "react-icons/fi";
import toast from "react-hot-toast";
import {
  createDashboardImage,
  deleteDashboardImage,
  getDashboardImages,
  updateDashboardImage,
} from "../../Services/dashboardImageService";

const BASE_URL = import.meta.env.VITE_BASE_URL || "";
const emptyForm = { priority: "0", status: true, file: null };

const DashboardImage = () => {
  const [images, setImages] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingImage, setEditingImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [openMenuId, setOpenMenuId] = useState(null);
  const fileInputRef = useRef(null);

  const loadImages = async () => {
    try {
      const response = await getDashboardImages();
      setImages(response.data || []);
    } catch (error) {
      toast.error(error.response?.data?.error?.message || "Failed to load dashboard images");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImages();
  }, []);

  useEffect(() => {
    if (!form.file) {
      setPreviewUrl("");
      return;
    }

    const url = URL.createObjectURL(form.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [form.file]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const startEditing = (image) => {
    setEditingImage(image);
    setForm({ priority: String(image.priority), status: image.status, file: null });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!editingImage && !form.file) {
      toast.error("Choose an image to upload");
      return;
    }

    const data = new FormData();
    data.append("priority", form.priority);
    data.append("status", String(form.status));
    if (form.file) data.append("loginImage", form.file);

    setSaving(true);
    try {
      if (editingImage) {
        await updateDashboardImage(editingImage._id, data);
        toast.success("Dashboard image updated");
      } else {
        await createDashboardImage(data);
        toast.success("Dashboard image uploaded");
      }
      resetForm();
      await loadImages();
    } catch (error) {
      toast.error(error.response?.data?.error?.message || "Failed to save dashboard image");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (image) => {
    if (!window.confirm("Delete this dashboard image?")) return;
    try {
      await deleteDashboardImage(image._id);
      toast.success("Dashboard image deleted");
      if (editingImage?._id === image._id) resetForm();
      await loadImages();
    } catch (error) {
      toast.error(error.response?.data?.error?.message || "Failed to delete dashboard image");
    }
  };

  return (
    <div className="p-6 h-full font-poppins">
      <h1 className="text-2xl font-bold text-[#0D877F] mb-6">Dashboard Images</h1>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-6 mb-8 space-y-4 max-w-2xl">
        <h2 className="text-lg font-semibold text-gray-800">
          {editingImage ? "Update Dashboard Image" : "Upload Dashboard Image"}
        </h2>
        {editingImage && (
          <img
            src={`${BASE_URL}${editingImage.image}`}
            alt="Current dashboard"
            className="w-48 h-28 object-cover rounded border"
          />
        )}
        <label className="block text-sm font-medium text-gray-700">
          Image {editingImage ? "(optional to keep current image)" : ""}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(event) => setForm((current) => ({ ...current, file: event.target.files[0] || null }))}
            className="block w-full mt-2 text-sm"
            required={!editingImage}
          />
        </label>
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Dashboard image preview"
            className="w-48 h-28 object-cover rounded border"
          />
        )}
        <label className="block text-sm font-medium text-gray-700">
          Priority
          <input
            type="number"
            min="0"
            value={form.priority}
            onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
            className="block w-full mt-2 px-3 py-2 border rounded-lg"
            required
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <input
            type="checkbox"
            checked={form.status}
            onChange={(event) => setForm((current) => ({ ...current, status: event.target.checked }))}
          />
          Active
        </label>
        <div className="flex gap-3">
          <button
            type="submit"
            disabled={saving}
            className="bg-[#0D877F] text-white px-5 py-2 rounded-lg disabled:opacity-60"
          >
            {saving ? "Saving..." : editingImage ? "Update Image" : "Upload Image"}
          </button>
          {editingImage && (
            <button type="button" onClick={resetForm} className="bg-gray-200 px-5 py-2 rounded-lg">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
        {loading ? (
          <div className="p-8 text-center text-gray-500">Loading dashboard images...</div>
        ) : images.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No dashboard images uploaded.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-white bg-theme-gradient-horizontal">
                <tr>
                  <th className="px-5 py-3">Sr. No.</th>
                  <th className="px-5 py-3">Image</th>
                  <th className="px-5 py-3">Priority</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {images.map((image, index) => (
                  <tr key={image._id} className="border-b">
                    <td className="px-5 py-3">{index + 1}</td>
                    <td className="px-5 py-3">
                      <img src={`${BASE_URL}${image.image}`} alt="Dashboard" className="w-32 h-20 object-cover rounded" />
                    </td>
                    <td className="px-5 py-3">{image.priority}</td>
                    <td className="px-5 py-3">{image.status ? "Active" : "Inactive"}</td>
                    <td className="px-5 py-3">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          aria-label="Image actions"
                          aria-expanded={openMenuId === image._id}
                          onClick={() => setOpenMenuId((current) => current === image._id ? null : image._id)}
                          className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
                        >
                          <FiMoreVertical size={18} />
                        </button>
                        {openMenuId === image._id && (
                          <ul className="absolute right-0 bottom-full mb-2 w-36 bg-white border border-gray-100 rounded-lg shadow-xl text-sm z-50 overflow-hidden">
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  startEditing(image);
                                }}
                                className="w-full px-4 py-2.5 hover:bg-[#0D877F]/10 flex items-center gap-3 text-[#0D877F] font-medium"
                              >
                                <FiEdit size={15} /> Edit
                              </button>
                            </li>
                            <li>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleDelete(image);
                                }}
                                className="w-full px-4 py-2.5 hover:bg-red-50 flex items-center gap-3 text-red-600 font-medium"
                              >
                                <FiTrash2 size={15} /> Delete
                              </button>
                            </li>
                          </ul>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardImage;
