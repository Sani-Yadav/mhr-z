from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("myapp", "0038_organization_attendance_email_notifications"),
    ]

    operations = [
        migrations.AddField(
            model_name="supportticket",
            name="admin_reply",
            field=models.TextField(blank=True, null=True),
        ),
    ]
