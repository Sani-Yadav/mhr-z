from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("myapp", "0037_landingpagecontent"),
    ]

    operations = [
        migrations.AddField(
            model_name="organization",
            name="attendance_email_notifications",
            field=models.BooleanField(default=False),
        ),
    ]
