import { LightningElement, api } from 'lwc';

export default class AccountTaskEditor extends LightningElement {
    @api open = false;
    @api priorityOptions = [];
    @api statusOptions = [];

    _task;
    subject = '';
    description = '';
    dueDate;
    priority = 'Low';
    status = 'Planned';

    @api
    set task(value) {
        this._task = value || {};
        this.subject = this._task.Subject__c || '';
        this.description = this._task.Description__c || '';
        this.dueDate = this._task.Due_Date__c || null;
        this.priority = this._task.Priority__c || 'Low';
        this.status = this._task.Status__c || 'Planned';
    }

    get task() {
        return this._task;
    }

    handleSubjectChange(event) {
        this.subject = event.target.value;
    }

    handleDescriptionChange(event) {
        this.description = event.target.value;
    }

    handleDueDateChange(event) {
        this.dueDate = event.target.value;
    }

    handlePriorityChange(event) {
        this.priority = event.target.value;
    }

    handleStatusChange(event) {
        this.status = event.target.value;
    }

    handleCancel() {
        this.dispatchEvent(new CustomEvent('cancel'));
    }

    handleSave() {
        const subjectValue = (this.subject || '').trim();
        const subjectInput = this.template.querySelector('[data-field="subject"]');
        const dueDateInput = this.template.querySelector('[data-field="dueDate"]');
        let hasError = false;

        if (subjectInput) {
            if (subjectValue.length < 5) {
                subjectInput.setCustomValidity('Subject must be at least 5 characters');
                hasError = true;
            } else {
                subjectInput.setCustomValidity('');
            }
            subjectInput.reportValidity();
        }

        if (dueDateInput) {
            if (!this.dueDate) {
                dueDateInput.setCustomValidity('Due Date is required');
                hasError = true;
            } else {
                dueDateInput.setCustomValidity('');
            }
            dueDateInput.reportValidity();
        }

        if (hasError) {
            return;
        }

        const priorityValue = this.priority || 'Low';
        const statusValue = this.status || 'Planned';

        const detail = {
            id: this._task && this._task.id,
            subject: subjectValue,
            description: this.description,
            dueDate: this.dueDate,
            priority: priorityValue,
            status: statusValue
        };
        this.dispatchEvent(new CustomEvent('save', { detail }));
    }
}