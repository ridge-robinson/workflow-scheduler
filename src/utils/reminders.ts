import { Workflow } from '../types';
import { getWeekEndByNumber } from './weekUtils';

export interface Reminder {
  id: string;
  workflowId: string;
  stepId: string;
  stepName: string;
  dueDate: Date; // End of week (Sunday)
  reminderDate: Date;
  assigneeRole?: string;
  status: 'pending' | 'sent' | 'completed';
  requirements: string[];
}

export function calculateReminders(workflow: Workflow, startDate: Date = new Date()): Reminder[] {
  const reminders: Reminder[] = [];

  workflow.steps.forEach((step) => {
    if (step.reminderDaysBefore && step.reminderDaysBefore > 0) {
      // Calculate the end of the week (Sunday) for this step
      const weekEnd = getWeekEndByNumber(step.weekNumber, startDate);
      
      // Calculate reminder date (days before week end)
      const reminderDate = new Date(weekEnd);
      reminderDate.setDate(reminderDate.getDate() - step.reminderDaysBefore);

      // Only create reminder if reminder date is in the future or today
      if (reminderDate >= new Date()) {
        // Create a more unique ID that includes the due date to prevent duplicates
        const uniqueId = `reminder-${workflow.id}-${step.id}-${weekEnd.getTime()}`;
        reminders.push({
          id: uniqueId,
          workflowId: workflow.id,
          stepId: step.id,
          stepName: step.name,
          dueDate: weekEnd, // Due date is the end of the week (Sunday)
          reminderDate,
          assigneeRole: step.assigneeRole,
          status: 'pending',
          requirements: step.requirements.map((r) => r.name),
        });
      }
    }
  });

  return reminders.sort((a, b) => a.reminderDate.getTime() - b.reminderDate.getTime());
}

export function getUpcomingReminders(
  reminders: Reminder[],
  daysAhead: number = 7
): Reminder[] {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() + daysAhead);

  return reminders.filter(
    (r) => r.reminderDate <= cutoffDate && r.status === 'pending'
  );
}

export function formatReminderMessage(reminder: Reminder): string {
  const daysUntil = Math.ceil(
    (reminder.dueDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
  );

  const daysText = daysUntil === 0 
    ? 'today (end of week)' 
    : daysUntil === 1 
    ? '1 day (end of week)'
    : `${daysUntil} days (end of week)`;

  return `Reminder: ${reminder.stepName} requirements due ${daysText}. Requirements: ${reminder.requirements.join(', ')}`;
}

