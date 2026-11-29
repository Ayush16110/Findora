import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import Button from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { ErrorBanner } from '../../../components/ui/FeedbackStates';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import { ITEM_CATEGORIES } from '../../../constants/itemConstants';
import { resolveAssetUrl } from '../../../lib/api/apiClient';
import { applyServerFieldErrors } from '../../../validation/authValidation';
import {
    itemCategoryRules,
    itemDescriptionRules,
    itemEventDateRules,
    itemLocationRules,
    itemTitleRules,
    validateItemImageFile,
} from '../../../validation/itemValidation';

function toDateInputValue(value) {
    if (!value) return '';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toISOString().slice(0, 10);
}

export default function ItemForm({
    mode = 'create',
    itemType = 'lost',
    initialItem = null,
    submitting = false,
    onSubmit,
    onCancel,
}) {
    const isEdit = mode === 'edit';
    const fileInputRef = useRef(null);

    const [selectedFile, setSelectedFile] = useState(null);
    const [fileError, setFileError] = useState('');
    const [previewUrl, setPreviewUrl] = useState(
        initialItem?.imageUrl ? resolveAssetUrl(initialItem.imageUrl) : null
    );
    const [removeImage, setRemoveImage] = useState(false);
    const [serverError, setServerError] = useState('');

    const {
        register,
        handleSubmit,
        setError,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: {
            title: initialItem?.title || '',
            category: initialItem?.category || ITEM_CATEGORIES[0],
            description: initialItem?.description || '',
            location: initialItem?.location || '',
            eventDate: toDateInputValue(initialItem?.eventDate),
        },
    });

    useEffect(() => {
        if (initialItem) {
            reset({
                title: initialItem.title || '',
                category: initialItem.category || ITEM_CATEGORIES[0],
                description: initialItem.description || '',
                location: initialItem.location || '',
                eventDate: toDateInputValue(initialItem.eventDate),
            });
            setPreviewUrl(initialItem.imageUrl ? resolveAssetUrl(initialItem.imageUrl) : null);
            setRemoveImage(false);
            setSelectedFile(null);
        }
    }, [initialItem, reset]);

    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    function handleFileChange(e) {
        const file = e.target.files?.[0] || null;
        if (!file) return;

        const errMsg = validateItemImageFile(file);
        if (errMsg) {
            setFileError(errMsg);
            e.target.value = '';
            return;
        }

        setFileError('');
        setRemoveImage(false);
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
    }

    function handleClearImage() {
        setSelectedFile(null);
        setFileError('');
        setPreviewUrl(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        if (isEdit && initialItem?.imageUrl) {
            setRemoveImage(true);
        }
    }

    async function submitForm(values) {
        if (fileError) return;
        setServerError('');

        const formData = new FormData();
        if (!isEdit) {
            formData.append('type', itemType);
        }
        formData.append('title', values.title.trim());
        formData.append('category', values.category);
        formData.append('description', values.description.trim());
        formData.append('location', values.location.trim());
        formData.append('eventDate', values.eventDate);

        if (selectedFile) {
            formData.append('image', selectedFile);
        } else if (isEdit && removeImage) {
            formData.append('removeImage', 'true');
        }

        try {
            await onSubmit(formData);
        } catch (err) {
            applyServerFieldErrors(err, setError);
            setServerError(err.message || 'Unable to save item report');
        }
    }

    const todayDate = new Date().toISOString().slice(0, 10);

    return (
        <Card className="p-6 sm:p-8">
            <ErrorBanner message={serverError} />

            <form onSubmit={handleSubmit(submitForm)} noValidate className="space-y-6">
                <div className="space-y-4">
                    <h2 className="text-base font-semibold text-[#0F172A]">Item Information</h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            id="item-title"
                            label="Item Name / Title"
                            type="text"
                            placeholder={
                                itemType === 'lost'
                                    ? 'e.g. Black Sony Headphones'
                                    : 'e.g. Blue Water Bottle'
                            }
                            required
                            error={errors.title?.message}
                            {...register('title', itemTitleRules)}
                        />

                        <div>
                            <Select
                                id="item-category"
                                label="Category"
                                {...register('category', itemCategoryRules)}
                            >
                                {ITEM_CATEGORIES.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </Select>
                            {errors.category?.message && (
                                <p className="mt-1 text-xs font-medium text-[#DC2626]" role="alert">
                                    {errors.category.message}
                                </p>
                            )}
                        </div>
                    </div>

                    <Textarea
                        id="item-description"
                        label="Description"
                        rows={4}
                        required
                        placeholder="Describe distinguishing features such as color, brand, stickers, or cover. Avoid sharing sensitive ID or card numbers."
                        hint="10-2000 characters. Keep private serial numbers out of public listings."
                        error={errors.description?.message}
                        {...register('description', itemDescriptionRules)}
                    />
                </div>

                <div className="space-y-4 border-t border-[#E2E8F0] pt-6">
                    <h2 className="text-base font-semibold text-[#0F172A]">Where &amp; When</h2>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <Input
                            id="item-location"
                            label={itemType === 'lost' ? 'Last Seen Location' : 'Found Location'}
                            type="text"
                            placeholder="e.g. Central Library, 2nd Floor"
                            required
                            error={errors.location?.message}
                            {...register('location', itemLocationRules)}
                        />

                        <Input
                            id="item-event-date"
                            label={itemType === 'lost' ? 'Date Lost' : 'Date Found'}
                            type="date"
                            max={todayDate}
                            required
                            error={errors.eventDate?.message}
                            {...register('eventDate', itemEventDateRules)}
                        />
                    </div>
                </div>

                <div className="space-y-3 border-t border-[#E2E8F0] pt-6">
                    <div>
                        <label
                            htmlFor="item-image"
                            className="block text-sm font-semibold text-[#1E293B]"
                        >
                            Item Photo{' '}
                            <span className="text-xs font-normal text-[#64748B]">(optional)</span>
                        </label>
                        <p className="mt-0.5 text-xs text-[#64748B]">
                            JPEG, PNG, or WebP up to 1 MB.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <input
                            ref={fileInputRef}
                            id="item-image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleFileChange}
                            className="sr-only"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <ImagePlus size={16} aria-hidden="true" />
                            {previewUrl ? 'Replace Photo' : 'Upload Photo'}
                        </Button>

                        {previewUrl && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleClearImage}
                                className="text-[#DC2626] hover:bg-[#FEE2E2]/50"
                            >
                                <Trash2 size={15} aria-hidden="true" />
                                Remove Photo
                            </Button>
                        )}
                    </div>

                    {fileError && (
                        <p className="text-xs font-medium text-[#DC2626]" role="alert">
                            {fileError}
                        </p>
                    )}

                    {previewUrl && (
                        <div className="mt-3 overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] sm:max-w-xs">
                            <img
                                src={previewUrl}
                                alt="Selected item preview"
                                className="aspect-[16/10] w-full object-cover"
                            />
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E8F0] pt-6">
                    <Button type="submit" size="lg" loading={submitting}>
                        {isEdit
                            ? submitting
                                ? 'Saving changes...'
                                : 'Save Changes'
                            : submitting
                              ? 'Publishing...'
                              : itemType === 'lost'
                                ? 'Publish Lost Report'
                                : 'Publish Found Report'}
                    </Button>
                    {onCancel && (
                        <Button
                            type="button"
                            variant="outline"
                            size="lg"
                            onClick={onCancel}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                    )}
                </div>
            </form>
        </Card>
    );
}
