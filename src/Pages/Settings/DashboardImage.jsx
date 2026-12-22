// import { useEffect, useRef, useState } from "react";
// import { FiEdit, FiMoreVertical, FiTrash2 } from "react-icons/fi";
// import toast from "react-hot-toast";
// import {
//   createDashboardImage,
//   deleteDashboardImage,
//   getDashboardImages,
//   updateDashboardImage,
// } from "../../Services/dashboardImageService";

// const BASE_URL = import.meta.env.VITE_BASE_URL || "";
// const emptyForm = { priority: "0", status: true, file: null };

// const DashboardImage = () => {
//   const [images, setImages] = useState([]);
//   const [form, setForm] = useState(emptyForm);
//   const [editingImage, setEditingImage] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [previewUrl, setPreviewUrl] = useState("");
//   const [openMenuId, setOpenMenuId] = useState(null);
//   const fileInputRef = useRef(null);

//   const loadImages = async () => {
//     try {
//       const response = await getDashboardImages();
//       setImages(response.data || []);
//     } catch (error) {
//       toast.error(error.response?.data?.error?.message || "Failed to load dashboard images");
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadImages();
//   }, []);

//   useEffect(() => {
//     if (!form.file) {
//       setPreviewUrl("");
//       return;
//     }

//     const url = URL.createObjectURL(form.file);
//     setPreviewUrl(url);
//     return () => URL.revokeObjectURL(url);
//   }, [form.file]);

//   const resetForm = () => {
//     setForm(emptyForm);
//     setEditingImage(null);
//     if (fileInputRef.current) fileInputRef.current.value = "";
//   };

//   const startEditing = (image) => {
//     setEditingImage(image);
//     setForm({ priority: String(image.priority), status: image.status, file: null });
//   };

//   const handleSubmit = async (event) => {
//     event.preventDefault();
//     if (!editingImage && !form.file) {
//       toast.error("Choose an image to upload");
//       return;
//     }

//     const data = new FormData();
//     data.append("priority", form.priority);
//     data.append("status", String(form.status));
//     if (form.file) data.append("loginImage", form.file);

//     setSaving(true);
//     try {
//       if (editingImage) {
//         await updateDashboardImage(editingImage._id, data);
//         toast.success("Dashboard image updated");
//       } else {
//         await createDashboardImage(data);
//         toast.success("Dashboard image uploaded");
//       }
//       resetForm();
//       await loadImages();
//     } catch (error) {
//       toast.error(error.response?.data?.error?.message || "Failed to save dashboard image");
//     } finally {
//       setSaving(false);
//     }
//   };

//   const handleDelete = async (image) => {
//     if (!window.confirm("Delete this dashboard image?")) return;
//     try {
//       await deleteDashboardImage(image._id);
//       toast.success("Dashboard image deleted");
//       if (editingImage?._id === image._id) resetForm();
//       await loadImages();
//     } catch (error) {
//       toast.error(error.response?.data?.error?.message || "Failed to delete dashboard image");
//     }
//   };

//   return (
//     <div className="p-6 h-full font-poppins">
//       <h1 className="text-2xl font-bold text-[#0D877F] mb-6">Dashboard Images</h1>

//       <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-lg p-6 mb-8 space-y-4 max-w-2xl">
//         <h2 className="text-lg font-semibold text-gray-800">
//           {editingImage ? "Update Dashboard Image" : "Upload Dashboard Image"}
//         </h2>
//         {editingImage && (
//           <img
//             src={`${BASE_URL}${editingImage.image}`}
//             alt="Current dashboard"
//             className="w-48 h-28 object-cover rounded border"
//           />
//         )}
//         <label className="block text-sm font-medium text-gray-700">
//           Image {editingImage ? "(optional to keep current image)" : ""}
//           <input
//             ref={fileInputRef}
//             type="file"
//             accept="image/*"
//             onChange={(event) => setForm((current) => ({ ...current, file: event.target.files[0] || null }))}
//             className="block w-full mt-2 text-sm"
//             required={!editingImage}
//           />
//         </label>
//         {previewUrl && (
//           <img
//             src={previewUrl}
//             alt="Dashboard image preview"
//             className="w-48 h-28 object-cover rounded border"
//           />
//         )}
//         <label className="block text-sm font-medium text-gray-700">
//           Priority
//           <input
//             type="number"
//             min="0"
//             value={form.priority}
//             onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
//             className="block w-full mt-2 px-3 py-2 border rounded-lg"
//             required
//           />
//         </label>
//         <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
//           <input
//             type="checkbox"
//             checked={form.status}
//             onChange={(event) => setForm((current) => ({ ...current, status: event.target.checked }))}
//           />
//           Active
//         </label>
//         <div className="flex gap-3">
//           <button
//             type="submit"
//             disabled={saving}
//             className="bg-[#0D877F] text-white px-5 py-2 rounded-lg disabled:opacity-60"
//           >
//             {saving ? "Saving..." : editingImage ? "Update Image" : "Upload Image"}
//           </button>
//           {editingImage && (
//             <button type="button" onClick={resetForm} className="bg-gray-200 px-5 py-2 rounded-lg">
//               Cancel
//             </button>
//           )}
//         </div>
//       </form>

//       <div className="bg-white rounded-xl shadow-lg overflow-hidden border border-gray-100">
//         {loading ? (
//           <div className="p-8 text-center text-gray-500">Loading dashboard images...</div>
//         ) : images.length === 0 ? (
//           <div className="p-8 text-center text-gray-500">No dashboard images uploaded.</div>
//         ) : (
//           <div className="overflow-x-auto">
//             <table className="w-full text-left">
//               <thead className="text-white bg-theme-gradient-horizontal">
//                 <tr>
//                   <th className="px-5 py-3">Sr. No.</th>
//                   <th className="px-5 py-3">Image</th>
//                   <th className="px-5 py-3">Priority</th>
//                   <th className="px-5 py-3">Status</th>
//                   <th className="px-5 py-3">Actions</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {images.map((image, index) => (
//                   <tr key={image._id} className="border-b">
//                     <td className="px-5 py-3">{index + 1}</td>
//                     <td className="px-5 py-3">
//                       <img src={`${BASE_URL}${image.image}`} alt="Dashboard" className="w-32 h-20 object-cover rounded" />
//                     </td>
//                     <td className="px-5 py-3">{image.priority}</td>
//                     <td className="px-5 py-3">{image.status ? "Active" : "Inactive"}</td>
//                     <td className="px-5 py-3">
//                       <div className="relative inline-block">
//                         <button
//                           type="button"
//                           aria-label="Image actions"
//                           aria-expanded={openMenuId === image._id}
//                           onClick={() => setOpenMenuId((current) => current === image._id ? null : image._id)}
//                           className="p-2 hover:bg-gray-100 rounded-full text-gray-500"
//                         >
//                           <FiMoreVertical size={18} />
//                         </button>
//                         {openMenuId === image._id && (
//                           <ul className="absolute right-0 bottom-full mb-2 w-36 bg-white border border-gray-100 rounded-lg shadow-xl text-sm z-50 overflow-hidden">
//                             <li>
//                               <button
//                                 type="button"
//                                 onClick={() => {
//                                   setOpenMenuId(null);
//                                   startEditing(image);
//                                 }}
//                                 className="w-full px-4 py-2.5 hover:bg-[#0D877F]/10 flex items-center gap-3 text-[#0D877F] font-medium"
//                               >
//                                 <FiEdit size={15} /> Edit
//                               </button>
//                             </li>
//                             <li>
//                               <button
//                                 type="button"
//                                 onClick={() => {
//                                   setOpenMenuId(null);
//                                   handleDelete(image);
//                                 }}
//                                 className="w-full px-4 py-2.5 hover:bg-red-50 flex items-center gap-3 text-red-600 font-medium"
//                               >
//                                 <FiTrash2 size={15} /> Delete
//                               </button>
//                             </li>
//                           </ul>
//                         )}
//                       </div>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default DashboardImage;

import { useEffect, useRef, useState } from "react";
import {
  FiEdit,
  FiMoreVertical,
  FiTrash2,
  FiPlus,
  FiX,
  FiImage,
  FiUploadCloud,
} from "react-icons/fi";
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
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fileInputRef = useRef(null);

  const loadImages = async () => {
    try {
      const response = await getDashboardImages();
      setImages(response.data || []);
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
          "Failed to load dashboard images",
      );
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

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const startEditing = (image) => {
    setEditingImage(image);
    setForm({
      priority: String(image.priority),
      status: image.status,
      file: null,
    });

    setIsModalOpen(true);
    setOpenMenuId(null);
  };

  const closeModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    resetForm();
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

      setIsModalOpen(false);
      resetForm();

      await loadImages();
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
          "Failed to save dashboard image",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (image) => {
    if (!window.confirm("Delete this dashboard image?")) return;
    try {
      await deleteDashboardImage(image._id);
      toast.success("Dashboard image deleted");

      if (editingImage?._id === image._id) {
        closeModal();
      }

      await loadImages();
    } catch (error) {
      toast.error(
        error.response?.data?.error?.message ||
          "Failed to delete dashboard image",
      );
    }
  };

  // const activeImages = images.filter((image) => image.status).length;
  // const inactiveImages = images.length - activeImages;

  return (
    <div className="min-h-full bg-slate-50 p-4 sm:p-6 font-poppins">
      {/* PAGE HEADER */}

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
            Dashboard Images
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Manage and organize your dashboard images.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 bg-[#0D877F] hover:bg-[#096D67] text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition shadow-sm"
        >
          <FiPlus size={18} />
          Create Image
        </button>
      </div>

      {/* SUMMARY CARDS */}

      {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">

        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-teal-50 text-[#0D877F]">
              <FiImage size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Total Images</p>
              <h3 className="text-xl font-bold text-gray-800">{images.length}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-green-50 text-green-600">
              <FiImage size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Active Images</p>
              <h3 className="text-xl font-bold text-gray-800">{activeImages}</h3>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 flex items-center justify-center rounded-lg bg-orange-50 text-orange-500">
              <FiImage size={20} />
            </div>
            <div>
              <p className="text-xs text-gray-500 font-medium">Inactive Images</p>
              <h3 className="text-xl font-bold text-gray-800">{inactiveImages}</h3>
            </div>
          </div>
        </div>

      </div> */}

      {/* TABLE */}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm font-bold text-gray-800">
              All Dashboard Images
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Manage uploaded images here.
            </p>
          </div>

          <span className="text-xs font-semibold text-[#0D877F] bg-teal-50 px-3 py-1.5 rounded-full">
            {images.length} Images
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading dashboard images...
          </div>
        ) : images.length === 0 ? (
          <div className="p-12 text-center">
            <FiImage size={35} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm font-semibold text-gray-700">
              No dashboard images uploaded
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Click Create Image to upload your first image.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="text-white text-sm uppercase">
                <tr>
                  <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">Sr. No.</th>
                  <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">Image</th>
                  <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">Priority</th>
                  <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">Status</th>
                  <th className="px-6 py-4 text-left font-medium tracking-wider bg-theme-gradient-horizontal">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {images.map((image, index) => (
                  <tr
                    key={image._id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-5 py-2 text-sm text-gray-600">
                      {index + 1}
                    </td>

                    <td className="px-5 py-2">
                      <img
                        src={`${BASE_URL}${image.image}`}
                        alt="Dashboard"
                        className="w-24 h-14 object-cover rounded-md border border-gray-200"
                      />
                    </td>

                    <td className="px-5 py-2 text-sm font-semibold text-gray-700">
                      {image.priority}
                    </td>

                    <td className="px-5 py-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                          image.status
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-600"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            image.status ? "bg-green-500" : "bg-red-500"
                          }`}
                        />
                        {image.status ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-2 text-right">
                      <div className="relative inline-block">
                        <button
                          type="button"
                          aria-label="Image actions"
                          aria-expanded={openMenuId === image._id}
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === image._id ? null : image._id,
                            )
                          }
                          className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition"
                        >
                          <FiMoreVertical size={18} />
                        </button>

                        {openMenuId === image._id && (
                          <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-gray-100 rounded-lg shadow-xl text-sm z-30 overflow-hidden">
                            <button
                              type="button"
                              onClick={() => startEditing(image)}
                              className="w-full px-4 py-2.5 hover:bg-teal-50 flex items-center gap-3 text-[#0D877F] font-medium"
                            >
                              <FiEdit size={15} />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                handleDelete(image);
                              }}
                              className="w-full px-4 py-2.5 hover:bg-red-50 flex items-center gap-3 text-red-600 font-medium"
                            >
                              <FiTrash2 size={15} />
                              Delete
                            </button>
                          </div>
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

      {/* CREATE / EDIT MODAL */}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* MODAL HEADER */}

            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingImage
                    ? "Edit Dashboard Image"
                    : "Create Dashboard Image"}
                </h2>
                <p className="text-xs text-gray-500 mt-1">
                  {editingImage
                    ? "Update your dashboard image details."
                    : "Upload a new dashboard image."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                className="p-2 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <FiX size={20} />
              </button>
            </div>

            {/* FORM */}

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {/* IMAGE FIELD */}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Dashboard Image
                  {!editingImage && (
                    <span className="text-red-500 ml-1">*</span>
                  )}
                </label>

                <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 bg-gray-50">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        file: event.target.files[0] || null,
                      }))
                    }
                    className="hidden"
                    id="dashboard-image-upload"
                    required={!editingImage}
                  />

                  <label
                    htmlFor="dashboard-image-upload"
                    className="cursor-pointer flex flex-col items-center justify-center text-center"
                  >
                    <FiUploadCloud size={30} className="text-[#0D877F] mb-2" />

                    <span className="text-sm font-semibold text-gray-700">
                      {form.file ? form.file.name : "Click to upload image"}
                    </span>

                    <span className="text-xs text-gray-400 mt-1">
                      PNG, JPG, JPEG or WEBP
                    </span>
                  </label>

                  {(previewUrl || (editingImage && editingImage.image)) && (
                    <div className="mt-4 flex justify-center">
                      <img
                        src={previewUrl || `${BASE_URL}${editingImage.image}`}
                        alt="Dashboard preview"
                        className="w-full max-w-xs h-36 object-cover rounded-lg border"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* PRIORITY */}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Priority
                </label>

                <input
                  type="number"
                  min="0"
                  value={form.priority}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      priority: event.target.value,
                    }))
                  }
                  className="w-full px-4 py-2.5 text-sm border border-gray-200 rounded-lg outline-none focus:ring-2 focus:ring-[#0D877F]/20 focus:border-[#0D877F]"
                  required
                />
              </div>

              {/* STATUS */}

              <div className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-gray-700">
                    Image Status
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Enable or disable this image.
                  </p>
                </div>

                <input
                  type="checkbox"
                  checked={form.status}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      status: event.target.checked,
                    }))
                  }
                  className="w-5 h-5 accent-[#0D877F] cursor-pointer"
                />
              </div>

              {/* FOOTER BUTTONS */}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0D877F] hover:bg-[#096D67] rounded-lg transition disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingImage
                      ? "Update Image"
                      : "Create Image"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardImage;
