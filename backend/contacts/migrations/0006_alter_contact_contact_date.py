from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ("contacts", "0005_alter_contact_contact_date"),
    ]

    operations = [
        migrations.AlterField(
            model_name="contact",
            name="contact_date",
            field=models.DateTimeField(default=django.utils.timezone.now),
        ),
    ]
