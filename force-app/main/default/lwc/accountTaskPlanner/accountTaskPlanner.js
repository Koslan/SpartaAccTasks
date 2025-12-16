import { LightningElement, api, wire } from 'lwc';
import { getRelatedListRecords } from 'lightning/uiRelatedListApi';
import { createRecord, updateRecord, deleteRecord } from 'lightning/uiRecordApi';

const OBJECT_API = 'Account_Task__c';
const FIELDS = [
    'Account_Task__c.Id',
    'Account_Task__c.Subject__c',
    'Account_Task__c.Description__c',
    'Account_Task__c.Due_Date__c',
    'Account_Task__c.Priority__c',
    'Account_Task__c.Status__c'
];

const STATUS_PLANNED = 'Planned';
const STATUS_DONE = 'Done';

const PRIORITY_LOW = 'Low';
const PRIORITY_MEDIUM = 'Medium';
const PRIORITY_HIGH = 'High';

const PRIORITY_ORDER = {
    [PRIORITY_LOW]: 0,
    [PRIORITY_MEDIUM]: 1,
    [PRIORITY_HIGH]: 2
};

const PRIORITY_OPTIONS = [
    { label: PRIORITY_LOW, value: PRIORITY_LOW },
    { label: PRIORITY_MEDIUM, value: PRIORITY_MEDIUM },
    { label: PRIORITY_HIGH, value: PRIORITY_HIGH }
];

const STATUS_OPTIONS = [
    { label: STATUS_PLANNED, value: STATUS_PLANNED },
    { label: STATUS_DONE, value: STATUS_DONE }
];

const ACTIONS = [
    { label: STATUS_DONE, name: 'done' },
    { label: 'Edit', name: 'edit' },
    { label: 'Delete', name: 'delete' }
];

const COLUMNS = [
    { label: 'Subject', fieldName: 'Subject__c', type: 'text' },
    { label: 'Description', fieldName: 'Description__c', type: 'text' },
    {
        label: 'Due Date',
        fieldName: 'DueDateFormatted',
        type: 'text',
        sortable: true,
        cellAttributes: { class: { fieldName: 'DueDateClass' } }
    },
    { label: 'Priority', fieldName: 'Priority__c', type: 'text', sortable: true },
    { label: 'Status', fieldName: 'Status__c', type: 'text' },
    {
        type: 'action',
        typeAttributes: { rowActions: ACTIONS }
    }
];

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default class AccountTaskPlanner extends LightningElement {
    @api recordId;
    columns = COLUMNS;
    accountTasks = [];
    sortByFieldApiName = 'Due_Date__c';
    sortByColumnName = 'DueDateFormatted';
    sortDirection = 'asc';
    isModalOpen = false;
    currentAccountTask;

    get priorityOptions() {
        return PRIORITY_OPTIONS;
    }

    get statusOptions() {
        return STATUS_OPTIONS;
    }

    @wire(getRelatedListRecords, {
        parentRecordId: '$recordId',
        relatedListId: 'Account_Tasks__r',
        fields: FIELDS
    })
    loadAccountTasks({ data }) {
        if (data) {
            const mappedAccountTasks = data.records.map(record => {
                const taskFields = record.fields;
                const dueDate = taskFields.Due_Date__c.value;
                const status = taskFields.Status__c.value;
                const priority = taskFields.Priority__c.value;
                const isDone = status === STATUS_DONE;
                const isOverdue = AccountTaskPlanner.isDueDateOverdueStatic(dueDate, isDone);

                return {
                    id: taskFields.Id.value,
                    Subject__c: taskFields.Subject__c.value,
                    Description__c: taskFields.Description__c.value,
                    Due_Date__c: dueDate,
                    DueDateFormatted: AccountTaskPlanner.formatDateAsShortStringStatic(dueDate),
                    DueDateClass: isOverdue ? 'slds-text-color_error' : '',
                    Priority__c: priority,
                    Status__c: status,
                    doneDisabled: isDone
                };
            });
            this.accountTasks = mappedAccountTasks;
            this.sortAccountTasks(this.sortByFieldApiName, this.sortDirection);
        }
    }

    handleCreateNewAccountTask() {
        this.currentAccountTask = null;
        this.isModalOpen = true;
    }

    handleAccountTaskEditorCancel() {
        this.isModalOpen = false;
        this.currentAccountTask = null;
    }

    async handleEditorSave(event) {
        const accountTaskInput = event.detail;
        try {
            if (accountTaskInput.id) {
                await this.updateExistingAccountTask(accountTaskInput);
            } else {
                await this.createNewAccountTask(accountTaskInput);
            }
            this.isModalOpen = false;
            this.currentAccountTask = null;
            this.sortAccountTasks(this.sortByFieldApiName, this.sortDirection);
        } catch (e) {
            throw e;
        }
    }

    async updateExistingAccountTask(accountTaskInput) {
        const fields = {
            Id: accountTaskInput.id,
            Subject__c: accountTaskInput.subject,
            Description__c: accountTaskInput.description,
            Due_Date__c: accountTaskInput.dueDate,
            Priority__c: accountTaskInput.priority,
            Status__c: accountTaskInput.status
        };
        await updateRecord({ fields });
        this.accountTasks = this.accountTasks.map(existingTask =>
            existingTask.id === accountTaskInput.id
                ? {
                      ...existingTask,
                      Subject__c: accountTaskInput.subject,
                      Description__c: accountTaskInput.description,
                      Due_Date__c: accountTaskInput.dueDate,
                      DueDateFormatted: AccountTaskPlanner.formatDateAsShortStringStatic(
                          accountTaskInput.dueDate
                      ),
                      DueDateClass: AccountTaskPlanner.isDueDateOverdueStatic(
                          accountTaskInput.dueDate,
                          accountTaskInput.status === STATUS_DONE
                      )
                          ? 'slds-text-color_error'
                          : '',
                      Priority__c: accountTaskInput.priority,
                      Status__c: accountTaskInput.status,
                      doneDisabled: accountTaskInput.status === STATUS_DONE
                  }
                : existingTask
        );
    }

    async createNewAccountTask(accountTaskInput) {
        const fields = {
            Account__c: this.recordId,
            Subject__c: accountTaskInput.subject,
            Description__c: accountTaskInput.description,
            Due_Date__c: accountTaskInput.dueDate,
            Priority__c: accountTaskInput.priority,
            Status__c: accountTaskInput.status
        };
        const createdRecord = await createRecord({ apiName: OBJECT_API, fields });
        const createdTask = {
            id: createdRecord.id,
            Subject__c: accountTaskInput.subject,
            Description__c: accountTaskInput.description,
            Due_Date__c: accountTaskInput.dueDate,
            DueDateFormatted: AccountTaskPlanner.formatDateAsShortStringStatic(
                accountTaskInput.dueDate
            ),
            DueDateClass: AccountTaskPlanner.isDueDateOverdueStatic(
                accountTaskInput.dueDate,
                accountTaskInput.status === STATUS_DONE
            )
                ? 'slds-text-color_error'
                : '',
            Priority__c: accountTaskInput.priority,
            Status__c: accountTaskInput.status,
            doneDisabled: accountTaskInput.status === STATUS_DONE
        };
        this.accountTasks = [...this.accountTasks, createdTask];
    }

    async updateStatus(id, status) {
        await updateRecord({ fields: { Id: id, Status__c: status } });
        this.accountTasks = this.accountTasks.map(task =>
            task.id === id
                ? {
                      ...task,
                      Status__c: status,
                      doneDisabled: status === STATUS_DONE
                  }
                : task
        );
    }

    handleDatatableSort(event) {
        this.sortByColumnName = event.detail.fieldName;
        this.sortDirection = event.detail.sortDirection;
        this.sortByFieldApiName =
            this.sortByColumnName === 'DueDateFormatted' ? 'Due_Date__c' : this.sortByColumnName;
        this.sortAccountTasks(this.sortByFieldApiName, this.sortDirection);
    }

    handleDatatableRowAction(event) {
        const actionName = event.detail.action.name;
        const rowAccountTask = event.detail.row;
        if (actionName === 'done') {
            this.updateStatus(rowAccountTask.id, STATUS_DONE);
        } else if (actionName === 'edit') {
            this.currentAccountTask = rowAccountTask;
            this.isModalOpen = true;
        } else if (actionName === 'delete') {
            this.deleteAccountTaskById(rowAccountTask.id);
        }
    }

    async deleteAccountTaskById(id) {
        await deleteRecord(id);
        this.accountTasks = this.accountTasks.filter(task => task.id !== id);
    }

    sortAccountTasks(field, direction) {
        const data = [...this.accountTasks];
        const isAsc = direction === 'asc';

        data.sort((a, b) => {
            let x = a[field] || '';
            let y = b[field] || '';

            if (field === 'Priority__c') {
                x = PRIORITY_ORDER[x] ?? Number.MAX_SAFE_INTEGER;
                y = PRIORITY_ORDER[y] ?? Number.MAX_SAFE_INTEGER;
            }

            if (x > y) {
                return isAsc ? 1 : -1;
            }
            if (x < y) {
                return isAsc ? -1 : 1;
            }
            return 0;
        });

        this.accountTasks = data;
    }

    static formatDateAsShortStringStatic(value) {
        if (!value) {
            return '';
        }
        const d = new Date(value);
        const day = d.getDate();

        const month = months[d.getMonth()];
        const year = String(d.getFullYear()).slice(2);
        return `${day} ${month} ${year}`;
    }

    static isDueDateOverdueStatic(dueDate, isDone) {
        if (!dueDate || isDone) {
            return false;
        }
        const today = new Date();
        const due = new Date(dueDate);
        return due < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    }
}