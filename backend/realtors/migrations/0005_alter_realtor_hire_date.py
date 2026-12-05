from django.db import migrations, models
import django.utils.timezone


class Migration(migrations.Migration):

    dependencies = [
        ("realtors", "0004_realtor_average_rating_realtor_bio_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="realtor",
            name="hire_date",
            field=models.DateTimeField(blank=True, default=django.utils.timezone.now),
        ),
    ]
